import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { matchServices, AUTOTYPE_QUERIES } from "../../data/serviceSearch";
import "./ServiceSearch.css";

/* Quick, tappable examples that seed the search and show how it works. */
const POPULAR = ["Handyman", "House cleaning", "TV mounting", "Dog grooming", "Painting"];

/*
 * Hero search bar with a typewriter placeholder. Typing a service name or a
 * problem-style query ("fridge not cooling") suggests matching services and,
 * on select, routes to that service's page (where the booking card lives).
 * SSR-safe: the typewriter runs only in a client effect.
 */
export default function ServiceSearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [typed, setTyped] = useState(AUTOTYPE_QUERIES[0]);
  const [active, setActive] = useState(0);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);

  const q = query.trim();
  const results = q ? matchServices(q).slice(0, 6) : [];
  const showList = focused && q.length > 0;

  // Typewriter placeholder — paused while the user is typing or focused.
  useEffect(() => {
    if (focused || query) return;
    let phrase = 0, char = 0, deleting = false, timer;
    const tick = () => {
      const full = AUTOTYPE_QUERIES[phrase];
      char += deleting ? -1 : 1;
      setTyped(full.slice(0, char));
      if (!deleting && char === full.length) {
        deleting = true; timer = setTimeout(tick, 1500); return;
      }
      if (deleting && char === 0) {
        deleting = false; phrase = (phrase + 1) % AUTOTYPE_QUERIES.length;
      }
      timer = setTimeout(tick, deleting ? 40 : 80);
    };
    timer = setTimeout(tick, 600);
    return () => clearTimeout(timer);
  }, [focused, query]);

  // Close the dropdown when clicking outside.
  useEffect(() => {
    const onDoc = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setFocused(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const go = (id) => { if (id) navigate(`/service/${id}`); };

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

  const viewAll = () => {
    const el = typeof document !== "undefined" && document.getElementById("services");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    else navigate("/#services");
  };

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
        <button type="button" className="ss-go" onClick={runSearch}>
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

      <div className="ss-chips">
        <span className="ss-chips-label">Popular</span>
        {POPULAR.map((c) => (
          <button key={c} type="button" className="ss-chip" onClick={() => pickChip(c)}>
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}
