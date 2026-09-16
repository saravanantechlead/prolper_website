/* ──────────────────────────────────────────────────────────
   Static pre-rendering for SEO.

   After `vite build`, this serves `dist/` and uses a headless browser
   to snapshot each marketing route into a static HTML file (with the
   fully-rendered content + per-page <title>/description/canonical/JSON-LD
   baked in). Search engines and social scrapers then get real HTML
   instead of an empty SPA shell.

   Firebase Hosting serves these files directly (cleanUrls), and falls
   back to the SPA for any route we don't pre-render.

   Run: npm run prerender   (or npm run build:prod to build + prerender)
   ────────────────────────────────────────────────────────── */
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { ALL_ROUTES } from "../src/data/routes.js";

const DIST = join(process.cwd(), "dist");
const PORT = 4321;
const BASE = `http://localhost:${PORT}`;

/* Every indexable route, from the shared manifest in src/data/routes.js —
   the same list the sitemap is built from, so a page cannot be pre-rendered
   without being listed, or listed without being pre-rendered. Add pages
   there, not here.

   Legal and privacy are deliberately absent: they load their markdown from
   Firestore at runtime, so a snapshot taken here would capture an empty
   page and ship it as the crawlable version. Pre-rendering those means
   moving the content into the build first. */
const ROUTES = ALL_ROUTES;

if (!existsSync(join(DIST, "index.html"))) {
  console.error("✗ dist/index.html not found — run `vite build` first.");
  process.exit(1);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

console.log("→ starting preview server…");
const server = spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], {
  stdio: "ignore",
  shell: process.platform === "win32",
});

let browser;
try {
  // wait for the server to accept connections
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(BASE);
      // Drain the body. Leaving it unconsumed keeps the socket parked in
      // undici's pool with a pending stream; minutes later its idle timeout
      // rejects that stream, and because nothing is awaiting it any more the
      // rejection is unhandled and takes the whole process down. That is a
      // crash AFTER most of the routes are captured, with an opaque
      // UND_ERR_INFO and no mention of this line — it only started showing up
      // once the run grew past the timeout. r.body.cancel() would do as well.
      await r.arrayBuffer();
      if (r.ok) break;
    } catch { /* not up yet */ }
    await wait(250);
  }

  browser = await chromium.launch();
  const page = await browser.newPage();

  // Capture every route FIRST (no writes), so the SPA fallback shell served
  // by the preview server stays pristine and each page gets only its own
  // <title>/description/canonical (no leftover home tags).
  const snapshots = [];
  let captured = 0;
  for (const route of ROUTES) {
    await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
    // Every page root is `<prefix>-page`. Listing them individually meant
    // /services and /locations matched nothing and burned the full 10s timeout
    // (plus 5s on the title wait) before falling through to the fixed delay.
    await page.waitForSelector('[class$="-page"], [class*="-page "]', { timeout: 10000 }).catch(() => {});
    await page.waitForFunction(() => document.title && document.title.length > 0, { timeout: 5000 }).catch(() => {});
    await wait(800);
    const html = await page.evaluate(() => {
      // index.html carries static fallback <title>/og/twitter tags for the
      // pre-JS and no-JS case, each marked data-seo-fallback. Helmet ADDS its
      // page-specific copy rather than replacing them, so a raw snapshot ships
      // two of each. Drop the static half; keep Helmet's.
      //
      // Document order cannot decide this: Helmet inserts its <title> BEFORE
      // the static one and its <meta> tags AFTER. The previous version sorted
      // on data-rh, which react-helmet-async only emits when rendering on the
      // server — on a live DOM the sort was a no-op and first-in-document won,
      // so all 137 pages shipped the home page's og:title, og:description and
      // og:url. Every shared city link resolved to the home page. Hence the
      // explicit marker in index.html rather than an inference.
      const head = document.head;
      const dedupe = (selector, keyOf) => {
        const groups = new Map();
        for (const el of head.querySelectorAll(selector)) {
          const key = keyOf(el);
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key).push(el);
        }
        for (const els of groups.values()) {
          // Prefer a Helmet tag (unmarked). If the route rendered no <Seo>,
          // every candidate is a fallback and the static one is kept.
          const keep = els.find((e) => !e.hasAttribute("data-seo-fallback")) ?? els[0];
          for (const el of els) if (el !== keep) el.remove();
          keep.removeAttribute("data-seo-fallback");
        }
      };
      // App Check's reCAPTCHA injects a badge, iframes and a script into
      // <body>, OUTSIDE #root — so React never cleans them up and they get
      // captured in the snapshot. On a real page load reCAPTCHA then tries to
      // render into a container that already has a widget, throws "placeholder
      // element must be empty", and never resolves: the chat hangs forever
      // instead of failing over to its FAQ answers. Strip them here.
      // NOTE: the App Check container is #fire_app_check_[DEFAULT] and holds a
      // SRC-LESS iframe, so it matched none of the recaptcha selectors below
      // and survived into every snapshot — which is exactly the failure this
      // block exists to prevent. Match it by id explicitly.
      for (const el of document.querySelectorAll(
        'script[src*="recaptcha"], iframe[src*="recaptcha"], .grecaptcha-badge, ' +
        '[id^="g-recaptcha"], textarea#g-recaptcha-response, [id^="fire_app_check"]'
      )) {
        if (!el.closest("#root")) el.remove();
      }
      // Any now-empty wrapper divs grecaptcha left directly on <body>.
      for (const el of [...document.body.children]) {
        if (el.tagName === "DIV" && !el.id && !el.className && !el.children.length && !el.textContent.trim()) {
          el.remove();
        }
      }

      // Vite's lazy-import helper injects <link rel="modulepreload" as="script">
      // at RUNTIME for each dynamic chunk it pulls in. Snapshotting the live DOM
      // bakes those into the static HTML, which turns a deliberately deferred
      // chunk — Firestore, for instance — back into a high-priority download
      // that races the LCP image. The build-time preloads Vite writes into
      // index.html itself carry no `as` attribute, so this only removes the
      // runtime ones and leaves the intended entry preloads alone.
      for (const el of document.querySelectorAll('link[rel="modulepreload"][as="script"]')) {
        el.remove();
      }

      dedupe("title", () => "title");
      /* robots is in here because Seo.jsx emits `noindex, follow` ONLY for
         pages that opt out, while index.html carries an `index, follow`
         fallback for every other page. Without dedupe a noindex page ships
         both and relies on crawlers picking the more restrictive one. */
      dedupe("meta[property^='og:'], meta[name^='twitter:'], meta[name='description'], " +
             "meta[name='robots']",
        (el) => el.getAttribute("property") || el.getAttribute("name"));
      return "<!doctype html>\n" + document.documentElement.outerHTML;
    });
    const outPath = route === "/"
      ? join(DIST, "index.html")
      : join(DIST, route.replace(/^\//, "") + ".html");
    snapshots.push({ route, outPath, html });
    if (++captured % 20 === 0 || captured === ROUTES.length) {
      console.log(`  ✓ captured ${captured}/${ROUTES.length}`);
    }
  }

  /* Every page must end up with ITS OWN canonical and og:url. Getting this
     wrong is invisible — the page looks perfect, and only a crawler or a
     shared link shows that 137 pages all claim to be the home page. It has
     happened once (see the dedupe note above), so it is asserted rather than
     assumed. Fail the build: a snapshot that self-identifies as the wrong URL
     is worse than no snapshot. */
  const mismatched = [];
  for (const { route, html: raw } of snapshots) {
    // Strip comments first: index.html's own explanatory comment names these
    // very tags and attributes, and the checks below would match the prose.
    const html = raw.replace(/<!--[\s\S]*?-->/g, "");
    const want = "https://www.prolper.com" + (route === "/" ? "/" : route);
    for (const [label, re] of [
      ["og:url", /<meta[^>]+property="og:url"[^>]+content="([^"]*)"/],
      ["canonical", /<link[^>]+rel="canonical"[^>]+href="([^"]*)"/],
    ]) {
      const got = html.match(re)?.[1];
      if (got !== want) mismatched.push(`${route} — ${label} is ${got ?? "MISSING"}, expected ${want}`);
    }
    /* Exactly one <title>, and it must agree with og:title — Seo.jsx sets them
       from the same string, so a disagreement means the dedupe kept the static
       fallback for one of the two groups. Cheap, and it caught precisely that. */
    const titles = html.match(/<title[^>]*>([\s\S]*?)<\/title>/g) || [];
    if (titles.length !== 1) mismatched.push(`${route} — ${titles.length} <title> elements, expected 1`);
    const title = titles[0]?.replace(/<[^>]*>/g, "");
    const ogTitle = html.match(/<meta[^>]+property="og:title"[^>]+content="([^"]*)"/)?.[1];
    if (title !== ogTitle) mismatched.push(`${route} — <title> "${title}" != og:title "${ogTitle}"`);
    /* The marker is a build-time hint; it must never reach a shipped page. */
    if (html.includes("data-seo-fallback")) mismatched.push(`${route} — data-seo-fallback leaked into the output`);
  }
  /* Snippet length is a warning, not a failure: an over-long description still
     works, Google just truncates it. Worth surfacing when new copy or a new
     city blurb pushes a page past what will actually be shown. */
  const longDesc = [];
  for (const { route, html: raw } of snapshots) {
    const d = raw.replace(/<!--[\s\S]*?-->/g, "")
      .match(/<meta[^>]+name="description"[^>]+content="([^"]*)"/)?.[1];
    if (d && d.length > 160) longDesc.push(`${route} (${d.length})`);
  }
  if (longDesc.length) {
    console.warn(
      `  ⚠ ${longDesc.length} page(s) have a meta description over 160 chars ` +
      `and will be truncated in search results:\n      ${longDesc.slice(0, 5).join(", ")}` +
      (longDesc.length > 5 ? `, +${longDesc.length - 5} more` : ""),
    );
  }

  if (mismatched.length) {
    console.error(
      `\n✗ prerender — ${mismatched.length} page(s) have inconsistent SEO tags:\n` +
      mismatched.slice(0, 10).map((m) => "    " + m).join("\n") +
      (mismatched.length > 10 ? `\n    ...and ${mismatched.length - 10} more` : "") +
      `\n\n  Nothing was written. Check the Helmet dedupe in this file.\n`,
    );
    process.exitCode = 1;
    throw new Error("canonical/og:url mismatch");
  }

  // Now write them all.
  for (const { outPath, html } of snapshots) {
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, html);
  }

  console.log(`✓ pre-rendered ${ROUTES.length} routes → dist/`);
} catch (err) {
  console.error("✗ prerender failed:", err.message);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill();
}
