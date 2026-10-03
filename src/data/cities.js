/* ──────────────────────────────────────────────────────────
   City pages for local SEO — service × city.

   SOURCE OF TRUTH: the `slug` values here MUST match the city ids in
   Firestore `provinces/ON.cities_dropdown`, and every city here must be
   `status: "enabled"` in `provinces/ON.cities`. That collection is what the
   apps and the web booking gate actually read — if a city ships a landing
   page but is disabled there, the page ranks and then refuses the booking.
   Run `npm run check:cities` to verify the two stay in sync.

   `center` is an approximate municipal centre (townships use their main
   population centre). It is ONLY a fallback geoPoint for provider fan-out when
   Places autocomplete is unavailable — the typed address is what the pro
   navigates to. Never treat it as the customer's actual location.

   Each city carries GENUINELY DISTINCT context (housing stock, geography,
   local character) so these read as real local pages rather than thin
   "doorway" duplicates, which Google demotes. The `context` paragraph is
   rendered into the page body, not just stuffed into the title.
   ────────────────────────────────────────────────────────── */

export const CITIES = {
  mississauga: {
    name: "Mississauga",
    region: "Peel",
    center: { lat: 43.589, lng: -79.6441 },
    blurb: "lakeside villages and Square One high-rises",
    context:
      "Mississauga runs from the waterfront villages of Port Credit and Clarkson up through the Square One high-rise core to the newer subdivisions around Meadowvale and Churchill Meadows — a wide mix of condo units, townhomes and large detached family homes.",
  },
};

export const CITY_SLUGS = Object.keys(CITIES);

/* Regions, for grouped internal linking on the landing pages. */
/* Cities served until October 2026, when the service area narrowed to
   Mississauga. Kept here ONLY so scripts/gen-redirects can 301 their pages —
   /service/cleaning/toronto and the other 89 were indexed, and dropping them
   to a 404 would throw away every link and ranking signal they built.
   Remove a slug from this list when (and only when) that city comes back and
   gets real pages again. */
export const RETIRED_CITY_SLUGS = [
  "toronto", "etobicoke", "brampton", "caledon", "markham", "vaughan",
  "oakville", "burlington", "milton", "halton-hills", "whitby", "ajax",
  "pickering", "hamilton", "guelph", "kitchener", "cambridge", "waterloo",
];

export const REGIONS = ["Peel"];

export const CITIES_BY_REGION = REGIONS.map((region) => ({
  region,
  slugs: CITY_SLUGS.filter((s) => CITIES[s].region === region),
}));

/* Human-readable service-area line, reused across pages and meta. */
/* Lowercased city name -> record, for resolving the free-text city strings that
   Firestore and Google Places hand back (neither gives us our slug). */
export const CITY_BY_NAME = new Map(
  CITY_SLUGS.map((slug) => [CITIES[slug].name.toLowerCase(), { slug, ...CITIES[slug] }])
);

/* Rough service-area bounding box — a soft locationBias for address
   autocomplete, so suggestions favour the area we actually serve.
   Narrowed to Mississauga (Oct 2026) along with the service area. It is a
   BIAS, not a restriction: an address just outside still resolves, and the
   booking gate gives it a proper "not yet covered" message rather than
   silently dropping it from the results. */
export const SERVICE_AREA_BOUNDS = { north: 43.72, south: 43.47, east: -79.52, west: -79.83 };

/* Last-resort geoPoint when a city cannot be resolved at all. Pointed at
   downtown Toronto until Oct 2026, which was wrong the moment Toronto stopped
   being served — an unresolved address fanned out from a city we do not
   cover. Mississauga city centre. */
export const SERVICE_AREA_CENTER = { lat: 43.5890, lng: -79.6441 };

export const SERVICE_AREA_LABEL = "Mississauga";
export const SERVICE_AREA_SHORT = "Mississauga";
export const CITY_COUNT = CITY_SLUGS.length;
