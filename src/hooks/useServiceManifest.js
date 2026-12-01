import { useEffect, useMemo, useState } from "react";
import { ENABLED_IDS } from "../data/serviceStatus.generated";

/* Maps the app's Material icon names (stored in Firestore) to the
   Bootstrap Icons the website uses. Unknown icons fall back to a briefcase. */
export const MATERIAL_TO_BI = {
  handyman:           "bi-tools",
  format_paint:       "bi-brush-fill",
  cleaning_services:  "bi-house-heart-fill",
  car_wash:           "bi-car-front-fill",
  pets:               "bi-heart-fill",
  calculate:          "bi-calculator",
  menu_book:          "bi-book-half",
  fitness_center:     "bi-heart-pulse-fill",
  bolt:               "bi-lightning-charge-fill",
  ac_unit:            "bi-snow",
  local_shipping:     "bi-truck",
};

export const biIcon = (materialName) =>
  MATERIAL_TO_BI[materialName] || "bi-briefcase-fill";

/* Accent palette applied to categories by position so the grid stays colourful
   regardless of how many categories the manifest returns. */
export const CATEGORY_ACCENTS = [
  "var(--brand)", "var(--legacy-0ea5e9)", "var(--info)", "var(--warning)", "var(--legacy-ec4899)", "var(--brand-light)",
  "var(--accent-violet)", "var(--error)", "var(--brand-strong)", "var(--legacy-f43f5e)", "var(--rating)", "var(--text-secondary)",
];

const EMPTY = { categories: [], services: [] };

/**
 * Loads services/services_manifest LIVE from Firestore and exposes only the
 * pieces the marketing site needs: curated categories and the list of *enabled*
 * services (which power the hero search). No hardcoded fallback — the data is
 * always the live manifest. The successful result is memoised in module state
 * so the hero search + category grid share a single read.
 *
 * Requires a public read rule on `services/services_manifest`; without it the
 * read is denied and the site shows an empty/error state (see `error`).
 */
let _cache = null;

export default function useServiceManifest() {
  const [data, setData] = useState(_cache);
  const [loading, setLoading] = useState(!_cache);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (_cache) return;
    let alive = true;
    (async () => {
      try {
        /* PERF: imported here rather than at module scope, so the ~590 KB
           Firebase SDK stays out of every page's eager chunk graph. */
        const { firestoreApi } = await import("../firebase");
        const { db, doc, getDoc } = await firestoreApi();
        const snap = await getDoc(doc(db, "services", "services_manifest"));
        if (!snap.exists()) throw new Error("services_manifest missing");
        const raw = snap.data() || {};

        // Curated categories shown to customers in the app.
        const categories = Array.isArray(raw.categories) ? raw.categories : [];

        // Only enabled services are bookable → only these are searchable.
        const services = Object.values(raw.services || {})
          .filter((s) => s && s.enabled === true)
          .map((s) => ({
            id:          s.id,
            title:       s.title || s.id,
            category:    s.category || "",
            description: s.description || "",
            tags:        Array.isArray(s.tags) ? s.tags : [],
            iconName:    s.iconName || "",
            recommended: s.recommendation === true,
          }))
          .sort((a, b) => a.title.localeCompare(b.title));

        const payload = { categories, services };
        _cache = payload; // cache successful reads only, so failures retry
        if (alive) { setData(payload); setLoading(false); }
      } catch (err) {
        console.error("services_manifest fetch failed:", err);
        if (alive) { setError(true); setLoading(false); }
      }
    })();
    return () => { alive = false; };
  }, []);

  const resolved = data || EMPTY;
  return { ...resolved, loading, error };
}

/* Build-time snapshot, written by scripts/gen-service-status.mjs. Used as the
   starting point so pre-rendered HTML already says the right thing. */
const BAKED = new Set(ENABLED_IDS);

/**
 * Whether a given service can currently be booked.
 *
 * Resolution order, and the reasoning for it:
 *  1. The live manifest, once it has loaded — the admin panel may have changed
 *     a service since the last build.
 *  2. Otherwise the build-time snapshot. That covers the first paint (no flash
 *     of the wrong CTA) and also a failed Firestore read, where falling back to
 *     "nothing is bookable" would close the whole funnel over a transient
 *     outage. A stale snapshot is the safer error.
 *
 * `resolved` says whether the live manifest has answered yet, for callers that
 * want to hold off on an irreversible action rather than trust the snapshot.
 */
export function useServiceStatus() {
  const { services, loading, error } = useServiceManifest();

  /* Memoised so `isEnabled` keeps a stable identity across renders. Callers
     put it in useMemo dependency lists, and a fresh closure every render would
     quietly turn those into no-ops. */
  return useMemo(() => {
    const live = !loading && !error ? new Set(services.map((s) => s.id)) : null;
    const ids = live ?? BAKED;

    return {
      isEnabled: (id) => ids.has(id),
      enabledIds: ids,
      resolved: live !== null,
      /* True when the live manifest disagrees with what was baked in — the
         build is out of date. Surfaced so it can be logged rather than pass
         silently. */
      stale: live !== null
        && (live.size !== BAKED.size || [...live].some((id) => !BAKED.has(id))),
    };
  }, [services, loading, error]);
}
