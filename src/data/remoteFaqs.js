/* ──────────────────────────────────────────────────────────
   Customer FAQs from Firestore `faqs`, for the chat helper.

   These are written by the team for the website/app, so they cover the
   operational questions the static content doesn't: cancellations, OTP
   trouble, estimates, invoices, account deletion, provider matching.

   Two things about the collection shape, both load-bearing:

   - It contains near-exact DUPLICATES (215 customer docs, 131 unique
     questions). We dedupe on question text, first write wins.
   - `isActive` is absent on most docs (166/215) and is never `false`.
     Filtering on `isActive === true` would silently drop three quarters of
     the FAQs, so we treat missing as active and only exclude an explicit
     `false`.

   CONTENT GUARD: a few docs predate the current catalogue and contradict the
   live site — advertising 150+ categories including plumbing and electrical,
   and listing Hamilton/Guelph/Kitchener as served. Publishing those would
   undo the work of not promising services we don't sell and cities that
   refuse bookings, so they're filtered out here and reported to the console.
   The correct answers for those three topics are the hand-written ones in
   faqAnswers.js, which are generated from the real service and city lists.
   Fixing them in Firestore is the real fix; this is the seatbelt.
   ────────────────────────────────────────────────────────── */
import { contradictsSite } from "./faqAnswers.js";

let cache = null; // Promise<{safe, all}>, one fetch per session.

/**
 * Load the active, deduped customer FAQs, in two forms:
 *
 *   safe — contradiction-filtered, for the non-AI fallback matcher, which
 *          returns an FAQ verbatim and so must never hold stale claims.
 *   all  — everything, for Gemini. The model is told the live service and
 *          city lists override any FAQ, so it can answer "150+ categories are
 *          planned, 8 are live today" instead of losing the answer entirely.
 *
 * Resolves to empty lists on any failure — the hand-written answers still
 * work, so a Firestore hiccup degrades the helper rather than breaking it.
 */
export function loadRemoteFaqs() {
  if (cache) return cache;
  cache = (async () => {
    try {
      /* PERF: imported on first use — the chat helper is the only caller, and
         a static import put the Firebase SDK on every page's critical path. */
      const { firestoreApi } = await import("../firebase");
      const { db, collection, getDocs, query, where } = await firestoreApi();
      const snap = await getDocs(
        query(collection(db, "faqs"), where("userType", "==", "customer"))
      );
      const seen = new Set();
      const safe = [];
      const all = [];
      const rejected = [];
      snap.forEach((d) => {
        const v = d.data() || {};
        const question = String(v.question || "").trim();
        const answer = String(v.answer || "").trim();
        if (!question || !answer) return;
        if (v.isActive === false) return;
        const key = question.toLowerCase();
        if (seen.has(key)) return;
        seen.add(key);

        const entry = { question, answer, order: typeof v.order === "number" ? v.order : 999 };
        all.push(entry);
        const reasons = contradictsSite(question, answer);
        if (reasons.length) rejected.push({ id: d.id, question, reasons });
        else safe.push(entry);
      });
      const byOrder = (a, b) => a.order - b.order;
      safe.sort(byOrder);
      all.sort(byOrder);
      if (rejected.length) {
        console.warn(
          `[faqs] ${rejected.length} Firestore FAQ(s) skipped — they contradict the live site. Fix them in the faqs collection:`,
          rejected
        );
      }
      return { safe, all };
    } catch (err) {
      console.error("[faqs] load failed", err);
      return { safe: [], all: [] };
    }
  })();
  return cache;
}
