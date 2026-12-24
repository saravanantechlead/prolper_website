import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { matchServices, AUTOTYPE_QUERIES } from "../../data/serviceSearch";
import { useServiceStatus } from "../../hooks/useServiceManifest";
import "./ServiceSearch.css";
import { trackServiceSearched, trackCategoryOpened } from "../../analytics";

/* Quick, tappable examples that seed the search and show how it works. */
const POPULAR = ["House cleaning", "Deep clean", "Move-out clean", "Office cleaning", "Condo cleaning"];

/*
 * Hero search bar with a typewriter placeholder. Typing a service name or a
 * problem-style query ("mount my TV") suggests matching services and,
 * on select, routes to that service's page (where the booking card lives).
 * SSR-safe: the typewriter runs only in a client effect.
 */
export default function ServiceSearch({ showChips = false }) {
  const navigate = useNavigate();
  const { isEnabled } = useServiceStatus();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [typed, setTyped] = useState(AUTOTYPE_QUERIES[0]);
  const [active, setActive] = useState(0);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);

  const q = query.trim();
  /* Bookable services first, then the rest. A disabled service still appears —
     its page is live and answers the question — but it is labelled and never
     outranks something the customer can actually book today. */
  const results = useMemo(() => {
    if (!q) return [];
    const m = matchServices(q);
    return [...m.filter((s) => isEnabled(s.id)), ...m.filter((s) => !isEnabled(s.id))]
      .slice(0, 6);
  }, [q, isEnabled]);

  /* The typewriter and the popular chips both promise bookable work, so they
     follow the manifest. If a disable ever emptied the list we keep the
     originals rather than animate a blank placeholder. */
  const autotype = useMemo(() => {
    const live = AUTOTYPE_QUERIES.filter((p) => matchServices(p).some((s) => isEnabled(s.id)));
    return live.length ? live : AUTOTYPE_QUERIES;
  }, [isEnabled]);

  const popular = useMemo(() => {
    const live = POPULAR.filter((c) => matchServices(c).some((s) => isEnabled(s.id)));
    return live.length ? live : POPULAR;
  }, [isEnabled]);
  const showList = focused && q.length > 0;

  // Typewriter placeholder — paused while the user is typing or focused.
  useEffect(() => {
    if (focused || query) return;
    let phrase = 0, char = 0, deleting = false, timer;
    const tick = () => {
      const full = autotype[phrase];
      char += deleting ? -1 : 1;
      setTyped(full.slice(0, char));
      if (!deleting && char === full.length) {
        deleting = true; timer = setTimeout(tick, 1500); return;
      }
      if (deleting && char === 0) {
        deleting = false; phrase = (phrase + 1) % autotype.length;
      }
      timer = setTimeout(tick, deleting ? 40 : 80);
    };
    timer = setTimeout(tick, 600);
    return () => clearTimeout(timer);
  }, [focused, query, autotype]);

  // Close the dropdown when clicking outside.
  useEffect(() => {
    const onDoc = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setFocused(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  // Someone "searched" when they stopped typing, not on every keystroke. Note
  // that only the result count is reported — the typed text never leaves the
  // browser, because people put addresses and phone numbers in search boxes.
  useEffect(() => {
    if (q.length < 3) return undefined;
    const t = setTimeout(() => trackServiceSearched(results.length), 700);
    return () => clearTimeout(t);
  }, [q, results.length]);

  const go = (id) => {
    if (!id) return;
    trackCategoryOpened(id, "service_search");
    navigate(`/service/${id}`);
  };

  // The Search button / Enter with no open list → jump to the best match.
  const runSearch = () => {
    const m = matchServices(q)[0];
    if (m) go(m.id);
    else inputRef.current?.focus();
  };

  // Popular chip → seed the query and reveal the live suggestions.
  const pickChip = (text) => {
    setQuery(text);
    setActive(0);
    setFocused(true);
    inputRef.current?.focus();
  };

  const onKeyDown = (e) => {
    if (!showList || results.length === 0) {
      if (e.key === "Enter") { e.preventDefault(); const m = matchServices(q)[0]; go(m?.id); }
      return;
    }
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => (i + 1) % results.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => (i - 1 + results.length) % results.length); }
    else if (e.key === "Enter") { e.preventDefault(); go(results[active]?.id || results[0]?.id); }
    else if (e.key === "Escape") { setFocused(false); }
  };

  const viewAll = () => navigate("/services");

  const placeholder = focused ? "Search a service or describe the problem…" : typed;

  return (
    <div className="ss" ref={wrapRef}>
      <div className={`ss-bar ${focused ? "is-focused" : ""}`}>
        <i className="bi bi-search ss-icon" />
        <input
          ref={inputRef}
          className="ss-input"
          type="text"
          value={query}
          placeholder={placeholder}
          aria-label="Search services"
          autoComplete="off"
          onChange={(e) => { setQuery(e.target.value); setActive(0); }}
          onFocus={() => setFocused(true)}
          onKeyDown={onKeyDown}
        />
        {query && (
          <button type="button" className="ss-clear" aria-label="Clear" onClick={() => { setQuery(""); setActive(0); }}>
            <i className="bi bi-x-lg" />
          </button>
        )}
        <button type="button" className="ss-go" aria-label="Search" onClick={runSearch}>
          <span>Search</span><i className="bi bi-arrow-right" />
        </button>

        {showList && (
          <ul className="ss-list" role="listbox">
            {results.length > 0 ? (
              results.map((s, i) => (
                <li
                  key={s.id}
                  role="option"
                  aria-selected={i === active}
                  className={`ss-opt ${i === active ? "is-active" : ""}`}
                  style={{ "--opt": s.accent }}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => { e.preventDefault(); go(s.id); }}
                >
                  <span className="ss-opt-ic"><i className={`bi ${s.icon}`} /></span>
                  <span className="ss-opt-name">{s.name}</span>
                  {!isEnabled(s.id) && <span className="ss-opt-soon">Coming soon</span>}
                  <i className="bi bi-arrow-right ss-opt-arrow" />
                </li>
              ))
            ) : (
              <li className="ss-empty">
                No exact match. <button type="button" onMouseDown={(e) => { e.preventDefault(); viewAll(); }}>Browse all services</button>
              </li>
            )}
          </ul>
        )}
      </div>

      {showChips && (
        <div className="ss-chips">
          <span className="ss-chips-label">Popular</span>
          {popular.map((c) => (
            <button key={c} type="button" className="ss-chip" onClick={() => pickChip(c)}>
              {c}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
