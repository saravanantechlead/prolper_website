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

/* Rough service-area bounding box — soft locationBias for address autocomplete.
   It moved west with the service area: at west: -80.10 it cut off Kitchener
   (-80.49), Waterloo (-80.52) and Cambridge (-80.31) entirely, and at
   south: 43.25 it clipped Hamilton (43.26). */
export const GTA_BOUNDS = { north: 44.05, south: 43.10, east: -78.80, west: -80.70 };

/* Last-resort geoPoint when we can't resolve a city at all (downtown Toronto). */
export const GTA_CENTER = { lat: 43.6532, lng: -79.3832 };

/* The served area is no longer GTA-only: Hamilton, Guelph and Waterloo Region
   sit outside it, so copy reading "the Greater Toronto Area" is now wrong. */
export const SERVICE_AREA_LABEL = "Mississauga";
export const SERVICE_AREA_SHORT = "Mississauga";
export const CITY_COUNT = CITY_SLUGS.length;
