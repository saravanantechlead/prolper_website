/* ──────────────────────────────────────────────────────────
   Mississauga neighbourhood pages for local SEO — service × area.

   This is the sub-city tier. The city tier (the served cities) lives in
   cities.js; both feed the same /service/:id/:area route, and the slug
   namespaces must not collide — see AREA_SLUG_COLLISIONS below.

   Each neighbourhood carries GENUINELY DISTINCT context (housing stock,
   character) so the generated pages are real local content, not thin
   "doorway" duplicates that Google penalises. The distinct `context`
   paragraph is rendered into the page body, not just the title.
   ────────────────────────────────────────────────────────── */

import { CITY_SLUGS } from "./cities.js";

export const NEIGHBORHOODS = {
  "port-credit": {
    name: "Port Credit",
    postal: "L5G",
    blurb: "lakeside condos and older waterfront homes",
    context:
      "Port Credit is Mississauga's waterfront village on Lake Ontario — a walkable mix of heritage houses, low-rise condos, and the shops and marinas along Lakeshore Road East.",
  },
  streetsville: {
    name: "Streetsville",
    postal: "L5M",
    blurb: "heritage houses and village-core properties",
    context:
      "Known as 'the village in the city,' Streetsville keeps its historic main street and older detached homes alongside newer family subdivisions north of the Credit River.",
  },
  "erin-mills": {
    name: "Erin Mills",
    postal: "L5L",
    blurb: "large family homes and master-planned crescents",
    context:
      "Erin Mills is one of Mississauga's big master-planned communities — mostly detached family homes and townhouses, anchored by Erin Mills Town Centre and the University of Toronto Mississauga nearby.",
  },
  "city-centre": {
    name: "City Centre",
    postal: "L5B",
    blurb: "high-rise condos and rental towers around Square One",
    context:
      "Mississauga City Centre is the downtown core around Square One — a dense cluster of high-rise condominiums and rental towers where apartment-friendly, quick-turnaround service matters most.",
  },
  meadowvale: {
    name: "Meadowvale",
    postal: "L5N",
    blurb: "townhomes and tree-lined planned streets",
    context:
      "Meadowvale is a green, planned community in the northwest — a mix of townhomes and detached houses wrapped around conservation land and Lake Aquitaine.",
  },
  "lorne-park": {
    name: "Lorne Park",
    postal: "L5H",
    blurb: "mature, large-lot custom homes",
    context:
      "Lorne Park is an established, leafy neighbourhood of large lots and custom homes between the QEW and the lake — properties where trusted, quality trades are in steady demand.",
  },
};

export const NEIGHBORHOOD_SLUGS = Object.keys(NEIGHBORHOODS);

// Services location-specific enough to warrant per-area pages.
// Pest control earns one on both counts: people search for a treatment near
// them, and it is one of the four services currently bookable — it would be
// odd for car-detailing and pet-care to hold area pages while a service we can
// actually fulfil does not. Drop the id to remove its six pages again.
export const LOCAL_SERVICE_IDS = [
  "handyman", "painting", "cleaning", "pest-control", "car-detailing", "pet-care",
];

// Every service × neighbourhood path (Mississauga sub-city tier).
export const AREA_ROUTES = LOCAL_SERVICE_IDS.flatMap((sid) =>
  NEIGHBORHOOD_SLUGS.map((slug) => `/service/${sid}/${slug}`)
);

/* The city tier is deliberately EMPTY since the service area narrowed to
   Mississauga alone (October 2026). With one city, /service/cleaning and
   /service/cleaning/mississauga would be the same page competing for the same
   search, so each service has ONE page, written around Mississauga, and
   firebase.json 301s the /mississauga variant onto it.
   If a second city is ever served, restore this to CITY_SLUGS.map(...) and the
   tier comes back everywhere — sitemap, prerender and internal links. */
export const CITY_ROUTES = [];

// Both tiers — consumed by the sitemap generator + prerenderer.
export const LOCAL_ROUTES = [...CITY_ROUTES, ...AREA_ROUTES];

/* A slug can only resolve to one thing on /service/:id/:area. If a
   neighbourhood is ever named the same as a city, one of them silently
   becomes unreachable, so surface it loudly at import time instead. */
export const AREA_SLUG_COLLISIONS = NEIGHBORHOOD_SLUGS.filter((s) =>
  CITY_SLUGS.includes(s)
);
if (AREA_SLUG_COLLISIONS.length) {
  throw new Error(
    `Slug collision between cities.js and neighborhoods.js: ${AREA_SLUG_COLLISIONS.join(", ")}`
  );
}
