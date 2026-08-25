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
import { LOCAL_ROUTES } from "../src/data/neighborhoods.js";

const DIST = join(process.cwd(), "dist");
const PORT = 4321;
const BASE = `http://localhost:${PORT}`;

// Routes to pre-render. (Legal/privacy pull markdown from Firestore at
// runtime, so they stay SPA-rendered and are intentionally excluded.)
const ROUTES = [
  "/",
  "/services",
  "/become-a-provider",
  "/service/handyman",
  "/service/painting",
  "/service/cleaning",
  "/service/car-detailing",
  "/service/pet-care",
  "/service/cpa-services",
  "/service/tutor",
  "/service/fitness-coach",
  // Service × GTA-city pages, then service × Mississauga-neighbourhood pages.
  ...LOCAL_ROUTES,
];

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
    try { const r = await fetch(BASE); if (r.ok) break; } catch { /* not up yet */ }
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
    await page.waitForSelector(".nh-page, .sl-page, .bp-page", { timeout: 10000 }).catch(() => {});
    await page.waitForFunction(() => document.title && document.title.length > 0, { timeout: 5000 }).catch(() => {});
    await wait(800);
    const html = await page.evaluate(() => {
      // index.html carries static fallback <title>/og tags for the pre-JS and
      // no-JS case. Helmet PREPENDS the page-specific ones rather than
      // replacing them, so the snapshot would ship two titles and two og:title
      // /og:url per page. Keep the Helmet copy (data-rh) and drop the
      // duplicate static one, so each page has exactly one of each.
      const head = document.head;
      const dedupe = (selector, keyOf) => {
        const seen = new Set();
        for (const el of [...head.querySelectorAll(selector)].sort(
          (a, b) => (b.hasAttribute("data-rh") ? 1 : 0) - (a.hasAttribute("data-rh") ? 1 : 0),
        )) {
          const key = keyOf(el);
          if (seen.has(key)) el.remove();
          else seen.add(key);
        }
      };
      // App Check's reCAPTCHA injects a badge, iframes and a script into
      // <body>, OUTSIDE #root — so React never cleans them up and they get
      // captured in the snapshot. On a real page load reCAPTCHA then tries to
      // render into a container that already has a widget, throws "placeholder
      // element must be empty", and never resolves: the chat hangs forever
      // instead of failing over to its FAQ answers. Strip them here.
      for (const el of document.querySelectorAll(
        'script[src*="recaptcha"], iframe[src*="recaptcha"], .grecaptcha-badge, ' +
        '[id^="g-recaptcha"], textarea#g-recaptcha-response'
      )) {
        if (!el.closest("#root")) el.remove();
      }
      // Any now-empty wrapper divs grecaptcha left directly on <body>.
      for (const el of [...document.body.children]) {
        if (el.tagName === "DIV" && !el.id && !el.className && !el.children.length && !el.textContent.trim()) {
          el.remove();
        }
      }

      dedupe("title", () => "title");
      dedupe("meta[property^='og:'], meta[name^='twitter:'], meta[name='description']",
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
