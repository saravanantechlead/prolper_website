import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { buildSystemInstruction, QUICK_REPLIES, GREETING } from "../../data/assistantContext";
import { answerFromFaq } from "../../data/faqAnswers";
import { loadRemoteFaqs } from "../../data/remoteFaqs";
import { trackHelpBotOpened, trackHelpBotMessageSent, trackHelpBotFailed, trackHelpBotLinkOpened, trackHelpBotAnsweredFromFaq } from "../../analytics";
import "./ChatHelper.css";

/*
 * On-site chat helper — Gemini via Firebase AI Logic.
 *
 * SETUP (one-time, Firebase console for prolper-apps):
 *   1. Build > AI Logic > enable, choosing the Gemini Developer API backend.
 *      That turns on firebasevertexai.googleapis.com for the project.
 *   2. Build > App Check > register this web app with reCAPTCHA Enterprise and
 *      ENFORCE it on AI Logic. Without enforcement the endpoint is callable by
 *      anyone who copies the Firebase config out of our bundle, and the bill
 *      is ours. Treat this as required, not optional.
 *
 * Answering is tiered, so the contact form is genuinely the last resort:
 *   1. Gemini, grounded in assistantContext.js.
 *   2. If that fails for any reason (API not enabled, quota, offline), the
 *      local FAQ engine in faqAnswers.js — deterministic, written by us, and
 *      good for the large majority of real questions.
 *   3. Only if BOTH come back empty do we hand off to the contact form.
 * That means the widget is useful before step 1 is done, and stays useful if
 * the AI backend ever goes down.
 */

/* Model replies may include ONE internal link as [label](/path). Anything that
   isn't a same-origin path is rendered as plain text — the model must never be
   able to put an arbitrary href, let alone markup, into the page. */
const LINK_RE = /\[([^\]]{1,60})\]\((\/[A-Za-z0-9/_-]{0,60})\)/g;

function RichText({ text }) {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(LINK_RE)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(
      <Link
        key={m.index}
        to={m[2]}
        className="ch-link"
        onClick={() => trackHelpBotLinkOpened(m[2])}
      >
        {m[1]} <i className="bi bi-arrow-right" />
      </Link>
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

// Keeps one visitor from burning the project's Gemini quota by holding Enter.
const MAX_TURNS = 25;

/* The AI path can HANG rather than fail — App Check's reCAPTCHA can sit
   unresolved, and a stalled stream never rejects. Without a ceiling the user
   watches typing dots forever and the FAQ fallback never runs, which is worse
   than having no AI at all. Any stall past this becomes a normal error. */
const AI_TIMEOUT_MS = 10000;

const withTimeout = (promise, ms, label) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
    ),
  ]);

export default function ChatHelper() {
  const location = useLocation();
  // The booking funnel puts Firebase's invisible-reCAPTCHA badge bottom-right,
  // so the launcher moves to the left there rather than sitting on top of it.
  // Hiding the helper on /book was the other option, but booking is exactly
  // where people get stuck, so it stays reachable.
  const onBooking = location.pathname.startsWith("/book");
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([{ role: "model", text: GREETING }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  const chatRef = useRef(null);   // Gemini ChatSession, created on first send
  const remoteFaqs = useRef({ safe: [], all: [] }); // team FAQs from Firestore
  // Once the AI tier has failed, don't pay the timeout again on every message.
  // If App Check or AI Logic is misconfigured it will fail identically all
  // session, so the first message absorbs the wait and the rest are instant.
  const aiDown = useRef(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  const turns = msgs.filter((m) => m.role === "user").length;
  const atLimit = turns >= MAX_TURNS;

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [msgs, busy, open]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    loadRemoteFaqs().then((f) => { remoteFaqs.current = f; });
  }, [open]);

  // Esc closes the panel, matching every other dismissible surface on the site.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const send = useCallback(async (text) => {
    const q = (text ?? "").trim();
    if (!q || busy || atLimit) return;

    setInput("");
    setMsgs((m) => [...m, { role: "user", text: q }, { role: "model", text: "" }]);
    setBusy(true);
    trackHelpBotMessageSent(location.pathname);

    try {
      if (aiDown.current) throw new Error("ai tier disabled for this session");
      if (!chatRef.current) {
        // The page the visitor is on is real context — someone asking "do you
        // cover my area?" from /service/painting/oakville means Oakville.
        // Gemini gets the FULL FAQ set: it can weigh "planned" against "live"
        // using the roadmap rule in the instruction, so a stale FAQ becomes a
        // correct nuanced answer rather than a dropped one.
        /* PERF: imported on first send. The chat is mounted on every page
           but used on few, and a static import made every visitor download
           the Firebase SDK before first paint. */
        const { getChatModel } = await import("../../firebase");
        const model = await getChatModel(
          buildSystemInstruction(remoteFaqs.current.all, location.pathname)
        );
        chatRef.current = model.startChat({ history: [] });
      }
      const result = await withTimeout(
        chatRef.current.sendMessageStream(q), AI_TIMEOUT_MS, "chat request"
      );
      let acc = "";
      for await (const chunk of result.stream) {
        acc += chunk.text() ?? "";
        setMsgs((m) => {
          const next = [...m];
          next[next.length - 1] = { role: "model", text: acc };
          return next;
        });
      }
      if (!acc.trim()) throw new Error("empty response");
    } catch (err) {
      console.error("[chat]", err);
      trackHelpBotFailed(err?.code || err?.message);
      chatRef.current = null; // don't reuse a session that may be half-open
      aiDown.current = true;

      // Tier 2: answer it ourselves before falling back to "contact us".
      const local = answerFromFaq(q, remoteFaqs.current.safe);
      const text = local
        ? local.link
          ? `${local.a}\n\n[${local.link.label}](${local.link.to})`
          : local.a
        : "I don't have an answer for that one. The contact form on the home page reaches a human who can help — or you can [browse all services](/services).";
      trackHelpBotAnsweredFromFaq(local ? "faq" : "none");
      setMsgs((m) => {
        const next = [...m];
        next[next.length - 1] = { role: "model", text };
        return next;
      });
    } finally {
      setBusy(false);
    }
  }, [busy, atLimit, location.pathname]);

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); }
  };

  return (
    <>
      <button
        type="button"
        className={`ch-fab ${open ? "is-open" : ""} ${onBooking ? "is-left" : ""}`}
        aria-label={open ? "Close help" : "Ask for help"}
        aria-expanded={open}
        onClick={() => {
          setOpen((o) => { if (!o) trackHelpBotOpened(location.pathname); return !o; });
        }}
      >
        <span className="ch-fab-label" aria-hidden="true">Ask for help</span>
        <i className={`bi ${open ? "bi-x-lg" : "bi-chat-dots-fill"}`} />
      </button>

      <div
        className={`ch-panel ${open ? "is-open" : ""} ${onBooking ? "is-left" : ""}`}
        role="dialog"
        aria-label="Ask for help"
        aria-hidden={!open}
      >
        <header className="ch-head">
          <span className="ch-head-dot" aria-hidden="true" />
          <div className="ch-head-text">
            <strong>Ask for help</strong>
            <small>Answers about services &amp; booking</small>
          </div>
          <button type="button" className="ch-close" aria-label="Close" onClick={() => setOpen(false)}>
            <i className="bi bi-x-lg" />
          </button>
        </header>

        <div className="ch-list" ref={listRef}>
          {msgs.map((m, i) => (
            <div key={i} className={`ch-msg ch-${m.role}`}>
              {m.text
                ? <RichText text={m.text} />
                : <span className="ch-dots" aria-label="Typing"><i /><i /><i /></span>}
            </div>
          ))}

          {msgs.length === 1 && !busy && (
            <div className="ch-quick">
              {QUICK_REPLIES.map((q) => (
                <button key={q} type="button" onClick={() => send(q)}>{q}</button>
              ))}
            </div>
          )}
        </div>

        <div className="ch-input">
          <textarea
            ref={inputRef}
            rows={1}
            placeholder={atLimit ? "Chat limit reached" : "Ask about a service, your city, or booking…"}
            value={input}
            disabled={busy || atLimit}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
          />
          <button
            type="button"
            className="ch-send"
            aria-label="Send"
            disabled={busy || atLimit || !input.trim()}
            onClick={() => send(input)}
          >
            <i className="bi bi-arrow-up" />
          </button>
        </div>
        <p className="ch-fineprint">
          {atLimit
            ? "That's the limit for one session — refresh to start a new chat."
            : "AI assistant. Prices always come from your matched pro, never from here."}
        </p>
      </div>
    </>
  );
}
