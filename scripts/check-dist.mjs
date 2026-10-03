/* ──────────────────────────────────────────────────────────
   Refuse to deploy a dist/ that was not pre-rendered.

   `npm run build` is bare `vite build`: it EMPTIES dist and stops before
   scripts/prerender.mjs runs, leaving a single index.html — the SPA shell.
   Deploying that replaces all 139 pre-rendered pages with a blank shell, so
   every URL returns 200 with no title, no description, no canonical and no
   content. It looks fine in a browser, because the SPA boots and paints; it
   is invisible to crawlers, and to anyone reading the deploy output.

   That shipped once and sat live until someone happened to check a page.
   Hence this: firebase.json runs it as a hosting predeploy hook, so the
   mistake fails loudly at the one moment it still costs nothing.

   Correct command is always: npm run build:prod
   ────────────────────────────────────────────────────────── */
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Resolved from this file, not from cwd: firebase's predeploy hook does not
// promise which directory it runs the command in.
const DIST = fileURLToPath(new URL("../dist", import.meta.url));
/* Compared against the route manifest, not a fixed floor. A hardcoded minimum
   was fine at 139 pages and wrong the moment the service area narrowed to
   Mississauga and the site became 46 — it blocked a correct deploy. The
   manifest is the thing that actually knows how many pages there should be. */
const { ALL_ROUTES } = await import("../src/data/routes.js");
const EXPECTED_PAGES = ALL_ROUTES.length;

if (!existsSync(DIST)) {
  console.error("\n✗ deploy — dist/ does not exist. Run: npm run build:prod\n");
  process.exit(1);
}

const walk = (dir, out = []) => {
  for (const e of readdirSync(dir)) {
    const full = join(dir, e);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (e.endsWith(".html")) out.push(full);
  }
  return out;
};

const pages = walk(DIST);
const fail = (msg) => {
  console.error(`\n✗ deploy blocked — ${msg}\n\n  Run:  npm run build:prod\n`);
  process.exit(1);
};

if (pages.length !== EXPECTED_PAGES) {
  fail(`dist/ has ${pages.length} HTML file(s); the route manifest declares ` +
       `${EXPECTED_PAGES}. ` +
       (pages.length <= 1
         ? "This looks like a bare `vite build` — the pre-render did not run."
         : "A route was added or removed without a rebuild, or a page failed to capture."));
}

/* Belt and braces: the marker only exists in the un-pre-rendered index.html,
   because the pre-renderer strips it from the tag it keeps. If it survives as
   an ATTRIBUTE anywhere, these files never went through prerender.mjs.
   (index.html's explanatory comment names the marker in prose, which is why
   comments are stripped before looking.) */
const stripComments = (s) => s.replace(/<!--[\s\S]*?-->/g, "");
const raw = pages.filter((f) =>
  /<[a-z]+[^>]*\sdata-seo-fallback/i.test(stripComments(readFileSync(f, "utf8"))),
);
if (raw.length) {
  fail(`${raw.length} page(s) still carry the data-seo-fallback attribute, ` +
       `so they were never pre-rendered (e.g. ${raw[0].replace(DIST, "dist")}).`);
}

/* ── The sitemap must describe exactly what was shipped ──────────────
   A <loc> with no page behind it spends crawl budget on a 404 and is the
   kind of error Search Console reports days later. A shipped page missing
   from the sitemap is how /about stayed invisible. Both are silent, so
   both are checked here against the files actually in dist/. */
const SITE = "https://www.prolper.com";
const indexFile = join(DIST, "sitemap.xml");
if (!existsSync(indexFile)) fail("dist/sitemap.xml is missing.");

const locsIn = (xml, tag = "loc") =>
  [...xml.matchAll(new RegExp(`<${tag}>([^<]+)</${tag}>`, "g"))].map((m) => m[1].trim());

const indexXml = readFileSync(indexFile, "utf8");
const children = locsIn(indexXml);
if (!children.length) fail("sitemap.xml lists no child sitemaps.");

const sitemapUrls = new Set();
for (const child of children) {
  const rel = child.replace(SITE + "/", "");
  const f = join(DIST, rel);
  if (!existsSync(f)) fail(`sitemap.xml references ${rel}, which is not in dist/.`);
  for (const loc of locsIn(readFileSync(f, "utf8"))) {
    if (!loc.startsWith(SITE + "/")) fail(`${rel} contains a non-canonical URL: ${loc}`);
    if (sitemapUrls.has(loc)) fail(`${loc} is listed in more than one sitemap.`);
    sitemapUrls.add(loc);
  }
}

/* dist/foo.html is served at /foo (cleanUrls); dist/index.html at /. */
const shipped = new Set(pages.map((f) => {
  const rel = f.replace(DIST, "").replace(/\\/g, "/").replace(/^\//, "");
  return SITE + "/" + (rel === "index.html" ? "" : rel.replace(/\.html$/, ""));
}));

const listedNotShipped = [...sitemapUrls].filter((u) => !shipped.has(u));
if (listedNotShipped.length) {
  fail(`${listedNotShipped.length} sitemap URL(s) have no page in dist/ ` +
       `(e.g. ${listedNotShipped[0]}).`);
}
/* A shipped page absent from the sitemap is normally the /about bug again —
   except for routes deliberately excluded, which the manifest names. Today
   that is /blog while it has no posts: pre-rendered so it loads fast, kept
   out of the index because an empty page should not be in one. */
const { NON_SITEMAP_ROUTES } = await import("../src/data/routes.js");
const allowedUnlisted = new Set(NON_SITEMAP_ROUTES.map((r) => SITE + r));
const shippedNotListed = [...shipped]
  .filter((u) => !sitemapUrls.has(u) && !allowedUnlisted.has(u));
if (shippedNotListed.length) {
  fail(`${shippedNotListed.length} pre-rendered page(s) are missing from the sitemap ` +
       `(e.g. ${shippedNotListed[0]}). Add the route to src/data/routes.js, or list it ` +
       `in NON_SITEMAP_ROUTES if that is intended.`);
}

/* And a route excluded from the sitemap must actually say noindex, or it is
   excluded from the sitemap while still being indexable — the worst of both. */
for (const r of NON_SITEMAP_ROUTES) {
  const f = join(DIST, (r === "/" ? "index" : r.replace(/^\//, "")) + ".html");
  if (!existsSync(f)) continue;
  const html = readFileSync(f, "utf8").replace(/<!--[\s\S]*?-->/g, "");
  if (!/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(html)) {
    fail(`${r} is kept out of the sitemap but does not carry a noindex robots tag.`);
  }
}

/* ── firebase.json must rewrite exactly the app-shell routes ─────────────
   Anything not a file and not rewritten gets 404.html with a 404 status. So
   a route the React app handles but the rewrites omit works in local dev and
   404s in production — silently, for real users. Checked against the
   manifest in both directions. */
{
  const { APP_SHELL_ROUTES } = await import("../src/data/routes.js");
  const fb = JSON.parse(readFileSync(new URL("../firebase.json", import.meta.url), "utf8"));
  const host = Array.isArray(fb.hosting) ? fb.hosting[0] : fb.hosting;
  const rewrites = (host.rewrites || []).filter((r) => r.destination === "/index.html").map((r) => r.source);
  const missing = APP_SHELL_ROUTES.filter((r) => !rewrites.includes(r));
  const extra = rewrites.filter((r) => !APP_SHELL_ROUTES.includes(r));
  if (missing.length) fail(`firebase.json does not rewrite app route(s) ${missing.join(", ")} — they would 404.`);
  if (extra.length) fail(`firebase.json rewrites ${extra.join(", ")}, which src/data/routes.js does not list.`);
  if (rewrites.some((r) => r.includes("!") || r === "**")) {
    fail("firebase.json has a catch-all rewrite again — every unknown URL would return 200 with the home page.");
  }
  const nf = join(DIST, "404.html");
  if (!existsSync(nf)) fail("dist/404.html is missing — unknown URLs would get Firebase's generic page.");
  if (!/name="robots"[^>]+noindex/.test(readFileSync(nf, "utf8").replace(/<!--[\s\S]*?-->/g, ""))) {
    fail("dist/404.html is not noindex.");
  }
}

/* ── Every retired city must still 301 ──────────────────────────────────
   The 90 /service/<svc>/<city> pages were indexed before the service area
   narrowed to Mississauga. Dropping them to a 404 throws away the links and
   ranking they built, so each retired slug needs a redirect. Checked here
   because the failure is invisible: the pages simply stop existing. */
{
  const { RETIRED_CITY_SLUGS } = await import("../src/data/cities.js");
  const fb = JSON.parse(readFileSync(new URL("../firebase.json", import.meta.url), "utf8"));
  const hostCfg = Array.isArray(fb.hosting) ? fb.hosting[0] : fb.hosting;
  const sources = new Set((hostCfg.redirects || []).map((r) => r.source));
  const missing = [...RETIRED_CITY_SLUGS, "mississauga"]
    .filter((s) => !sources.has(`/service/:svc/${s}`));
  if (missing.length) {
    fail(`firebase.json has no redirect for retired city page(s): ${missing.join(", ")}. ` +
         `Those URLs are indexed; they must 301, not 404.`);
  }
}

/* One robots directive per page. Two is not a crash, it is an ambiguity that
   resolves differently across crawlers — and it is how a noindex page can end
   up also claiming index, follow. */
for (const f of pages) {
  const html = readFileSync(f, "utf8").replace(/<!--[\s\S]*?-->/g, "");
  const n = (html.match(/<meta[^>]+name="robots"/gi) || []).length;
  if (n > 1) fail(`${f.replace(DIST, "dist")} has ${n} robots meta tags; expected 1.`);
}

/* No orphan sitemaps. A child sitemap that is shipped but not referenced by
   the index still gets fetched by crawlers that remember the URL, and may
   list pages that no longer exist. */
{
  const shippedSitemaps = readdirSync(DIST).filter((f) => /^sitemap-.*\.xml$/.test(f));
  const referenced = new Set(children.map((c) => c.replace(SITE + "/", "")));
  const orphans = shippedSitemaps.filter((f) => !referenced.has(f));
  if (orphans.length) {
    fail(`dist/ ships sitemap file(s) the index does not reference: ${orphans.join(", ")}.`);
  }
}

/* lastmod must be a valid W3C datetime — Google drops the whole field on a
   malformed one, silently. */
for (const child of children) {
  const rel = child.replace(SITE + "/", "");
  for (const d of locsIn(readFileSync(join(DIST, rel), "utf8"), "lastmod")) {
    if (Number.isNaN(Date.parse(d))) fail(`${rel} has an unparseable <lastmod>: ${d}`);
  }
}

console.log(
  `✓ deploy check — ${pages.length} pre-rendered pages, ` +
  `${sitemapUrls.size} sitemap URLs across ${children.length} sitemaps, all matched`,
);
