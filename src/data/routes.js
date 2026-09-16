/* ──────────────────────────────────────────────────────────
   THE route manifest. Every indexable page, in one place.

   This exists because the list used to live in two places — scripts/
   prerender.mjs and scripts/gen-sitemap.mjs — and adding a page meant
   remembering to edit both. Miss one and the failure is silent: the page
   either never gets pre-rendered (crawlers see an empty shell) or never
   reaches the sitemap (nothing links it). /about shipped orphaned for months
   for exactly that reason.

   Anything added here is pre-rendered AND listed in the sitemap. There is no
   way to get one without the other.

   NOT here on purpose:
     /legal/*, /privacy-policy  — content loads from Firestore at runtime, so
                                  a pre-rendered snapshot would be empty.
     /book, /app, /get-app      — app/flow surfaces, not search landing pages.
   Adding any of those means solving the rendering first; see the note in
   scripts/prerender.mjs.
   ────────────────────────────────────────────────────────── */
import { SERVICE_CONTENT } from "./services.js";
import { CITY_ROUTES, AREA_ROUTES } from "./neighborhoods.js";

/* Core marketing pages. */
export const CORE_ROUTES = [
  "/",
  "/services",
  "/become-a-provider",
  "/about",
  "/locations",
  "/contact",
];

/* One hub per service, GTA-wide. Derived, so adding a service to the data
   files adds its page everywhere without touching this file. */
export const SERVICE_ROUTES = Object.keys(SERVICE_CONTENT).map((id) => `/service/${id}`);

export { CITY_ROUTES, AREA_ROUTES };

/* Grouped for the segmented sitemaps: Search Console reports indexing per
   submitted sitemap, so keeping the tiers separate means "how many city pages
   got indexed?" is a question the console can actually answer. */
export const ROUTE_GROUPS = [
  { name: "pages",    routes: CORE_ROUTES },
  { name: "services", routes: SERVICE_ROUTES },
  { name: "cities",   routes: CITY_ROUTES },
  { name: "areas",    routes: AREA_ROUTES },
];

export const ALL_ROUTES = ROUTE_GROUPS.flatMap((g) => g.routes);

/* Which source files decide a route's content. Used to give each URL an
   HONEST <lastmod> from git history rather than the build timestamp — a
   sitemap where every lastmod equals "now" on every build is noise, and
   Google treats it as such. */
export const ROUTE_SOURCES = {
  "/":                   ["src/pages/Home/Home.jsx", "src/sections", "src/data/siteContent.js"],
  "/services":           ["src/pages/ExploreServices/ExploreServices.jsx", "src/data/siteContent.js"],
  "/become-a-provider":  ["src/pages/BecomeProvider/BecomeProvider.jsx"],
  "/about":              ["src/pages/About/About.jsx"],
  "/locations":          ["src/pages/Locations/Locations.jsx", "src/data/cities.js", "src/data/neighborhoods.js"],
  "/contact":            ["src/pages/Contact/Contact.jsx", "src/sections/ContactSection"],
};
/* Everything under /service/ is rendered by one component from one data file. */
export const SERVICE_PAGE_SOURCES = ["src/pages/ServiceLanding/ServiceLanding.jsx", "src/data/services.js"];
export const CITY_PAGE_SOURCES = [...SERVICE_PAGE_SOURCES, "src/data/cities.js"];
export const AREA_PAGE_SOURCES = [...SERVICE_PAGE_SOURCES, "src/data/neighborhoods.js"];
