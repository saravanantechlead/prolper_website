/* ──────────────────────────────────────────────────────────
   Generate the sitemap set into public/ from src/data/routes.js.

     sitemap.xml            index — the only URL submitted to Search Console
     sitemap-pages.xml      core marketing pages
     sitemap-services.xml   service hubs
     sitemap-cities.xml     service × city
     sitemap-areas.xml      service × Mississauga neighbourhood

   WHY SEGMENTED, at 139 URLs when the limit is 50,000: Search Console reports
   coverage per submitted sitemap. One file answers "are my pages indexed?"
   with a single number dominated by the 125 local pages. Four files answer it
   per tier, so "Google indexed the core pages but not the city tier" is
   visible instead of inferred. The index keeps one URL to submit.

   WHY <lastmod> AND NOT changefreq/priority: Google's documentation says it
   ignores both changefreq and priority, and has for years — they were bytes
   claiming a signal nobody reads. lastmod IS used, but only while it stays
   honest, so each URL's value comes from the git history of the files that
   render it. Rebuilding without changing a page leaves its lastmod alone; a
   sitemap where every date is "now" on every build teaches Google to ignore
   the field.

   Run: npm run gen:sitemap   (build:prod runs it automatically)
   ────────────────────────────────────────────────────────── */
import { writeFileSync, existsSync, statSync, readdirSync, unlinkSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import {
  ROUTE_GROUPS, SITEMAP_ROUTES, ROUTE_SOURCES,
  SERVICE_PAGE_SOURCES, CITY_PAGE_SOURCES, AREA_PAGE_SOURCES,
} from "../src/data/routes.js";

const SITE = "https://www.prolper.com";
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PUBLIC = join(ROOT, "public");

/* Last commit touching any of `paths`, as a W3C datetime.
   Falls back to file mtime, then to null — a missing lastmod is valid and far
   better than a wrong one, so nothing here is allowed to fail the build. */
const gitCache = new Map();
function lastModified(paths) {
  const key = paths.join("|");
  if (gitCache.has(key)) return gitCache.get(key);
  let out = null;
  const existing = paths.filter((p) => existsSync(join(ROOT, p)));
  if (existing.length) {
    try {
      const iso = execFileSync("git", ["log", "-1", "--format=%cI", "--", ...existing],
        { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
      if (iso) out = iso;
    } catch { /* not a git checkout, or git unavailable */ }
    if (!out) {
      const newest = Math.max(...existing.map((p) => statSync(join(ROOT, p)).mtimeMs));
      if (Number.isFinite(newest)) out = new Date(newest).toISOString();
    }
  }
  gitCache.set(key, out);
  return out;
}

/* & < > must be escaped in a <loc>; none of our slugs contain them today, but
   a city called "Kitchener & Waterloo" should not silently emit broken XML. */
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
                    .replace(/"/g, "&quot;").replace(/'/g, "&apos;");

const urlEntry = (route, sources) => {
  const mod = lastModified(sources);
  return `  <url>\n    <loc>${esc(SITE + route)}</loc>` +
         (mod ? `\n    <lastmod>${mod}</lastmod>` : "") + `\n  </url>`;
};

const urlset = (body) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;

const written = [];
for (const { name, routes } of ROUTE_GROUPS) {
  /* A tier can be empty — the city tier is, since the service area narrowed to
     Mississauga. Emitting an empty <urlset> and pointing the index at it tells
     Google to fetch a file that says nothing. */
  if (!routes.length) continue;
  /* Every route in a /service/ tier shares one component and one data file,
     so the whole group shares a lastmod. The core pages each have their own. */
  const groupSources = {
    services: SERVICE_PAGE_SOURCES,
    cities: CITY_PAGE_SOURCES,
    areas: AREA_PAGE_SOURCES,
  }[name] ?? null;
  const sourcesFor = (r) => groupSources ?? ROUTE_SOURCES[r] ?? [];
  const body = routes.map((r) => urlEntry(r, sourcesFor(r))).join("\n");
  const file = `sitemap-${name}.xml`;
  writeFileSync(new URL(`../public/${file}`, import.meta.url), urlset(body));
  /* The index's lastmod for a child is the newest lastmod inside it. */
  const newest = routes
    .map((r) => lastModified(sourcesFor(r)))
    .filter(Boolean).sort().pop() ?? null;
  written.push({ file, count: routes.length, lastmod: newest });
}

/* Delete sitemap files we no longer write. public/ is copied verbatim into
   dist/, so a child sitemap that stops being generated — as sitemap-cities.xml
   did when the service area narrowed to one city — keeps shipping, still
   listing URLs that now redirect. It is unreferenced by the index, which makes
   it invisible until a crawler fetches the URL it already knows. */
const keep = new Set(written.map((w) => w.file));
for (const f of readdirSync(PUBLIC)) {
  if (/^sitemap-.*\.xml$/.test(f) && !keep.has(f)) {
    unlinkSync(join(PUBLIC, f));
    console.log(`  removed stale ${f}`);
  }
}

const index =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  written.map(({ file, lastmod }) =>
    `  <sitemap>\n    <loc>${SITE}/${file}</loc>` +
    (lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : "") + `\n  </sitemap>`).join("\n") +
  `\n</sitemapindex>\n`;
writeFileSync(new URL("../public/sitemap.xml", import.meta.url), index);

const dupes = SITEMAP_ROUTES.length - new Set(SITEMAP_ROUTES).size;
if (dupes) throw new Error(`${dupes} duplicate route(s) in the manifest`);

console.log(
  `✓ sitemap.xml — index of ${written.length} sitemaps, ${SITEMAP_ROUTES.length} URLs\n` +
  written.map((w) => `    ${w.file.padEnd(22)} ${String(w.count).padStart(3)} URLs`).join("\n"),
);
