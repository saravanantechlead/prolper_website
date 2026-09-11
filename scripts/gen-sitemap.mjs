/* ──────────────────────────────────────────────────────────
   Generate public/sitemap.xml from the route data.

   The sitemap used to be hand-maintained, which drifts the moment a city or
   service is added. This derives it from the same modules the router and the
   prerenderer use, so the three can't disagree.

   Run: npm run gen:sitemap   (build:prod runs it automatically)
   ────────────────────────────────────────────────────────── */
import { writeFileSync } from "node:fs";
import { SERVICE_CONTENT } from "../src/data/services.js";
import { CITY_ROUTES, AREA_ROUTES } from "../src/data/neighborhoods.js";

const SITE = "https://www.prolper.com";

const entries = [
  { loc: "/",                  changefreq: "weekly",  priority: "1.0" },
  { loc: "/services",          changefreq: "weekly",  priority: "0.9" },
  { loc: "/become-a-provider", changefreq: "weekly",  priority: "0.9" },
  { loc: "/about",             changefreq: "yearly",  priority: "0.5" },
  { loc: "/locations",         changefreq: "monthly", priority: "0.8" },
  { loc: "/contact",           changefreq: "yearly",  priority: "0.6" },
  // Service hubs (GTA-wide).
  ...Object.keys(SERVICE_CONTENT).map((id) => ({
    loc: `/service/${id}`, changefreq: "monthly", priority: "0.8",
  })),
  // City tier — the main local-search surface.
  ...CITY_ROUTES.map((loc) => ({ loc, changefreq: "monthly", priority: "0.7" })),
  // Mississauga sub-city tier: deeper long-tail, so ranked below cities.
  ...AREA_ROUTES.map((loc) => ({ loc, changefreq: "monthly", priority: "0.6" })),
];

const seen = new Set();
for (const e of entries) {
  if (seen.has(e.loc)) throw new Error(`Duplicate sitemap entry: ${e.loc}`);
  seen.add(e.loc);
}

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map((e) => `  <url>
    <loc>${SITE}${e.loc}</loc>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`).join("\n")}
</urlset>
`;

writeFileSync(new URL("../public/sitemap.xml", import.meta.url), xml);
console.log(`✓ sitemap.xml — ${entries.length} URLs`);
