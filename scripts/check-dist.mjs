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
const MIN_PAGES = 100; // 139 today; a floor, not an exact count, so adding
                       // or removing a city does not fail the deploy.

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

if (pages.length < MIN_PAGES) {
  fail(`dist/ has ${pages.length} HTML file(s), expected at least ${MIN_PAGES}. ` +
       `This looks like a bare \`vite build\` — the pre-render did not run.`);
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
const shippedNotListed = [...shipped].filter((u) => !sitemapUrls.has(u));
if (shippedNotListed.length) {
  fail(`${shippedNotListed.length} pre-rendered page(s) are missing from the sitemap ` +
       `(e.g. ${shippedNotListed[0]}). Add the route to src/data/routes.js.`);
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
