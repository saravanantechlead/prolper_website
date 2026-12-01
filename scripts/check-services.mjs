/* ──────────────────────────────────────────────────────────
   Verify src/data/siteContent.js SERVICES matches Firestore
   `services/services_manifest`.

   The site and the apps read different sources. Everything the website
   publishes about a service — the /services grid, the /service/:id landing
   page, its sitemap entry, the hero search, the booking flow — is generated
   from the static SERVICES list, because those pages are pre-rendered and
   carry hand-written copy and FAQs the manifest does not hold. Bookability,
   meanwhile, comes from the manifest, which the admin panel edits.

   So the two drift silently in both directions: disable a service in the
   admin panel and the website keeps ranking a page that funnels customers
   into a service no pro can accept; enable a new one and the website never
   mentions it. This fails the build on the first case and warns on the
   second, the same way check-cities.mjs does for provinces/ON.

   Run: npm run check:services
   ────────────────────────────────────────────────────────── */
import { readFileSync } from "node:fs";
import { SERVICES } from "../src/data/siteContent.js";
import { SERVICE_CONTENT } from "../src/data/services.js";
import {
  SERVICE_ALIASES,
  AUTOTYPE_QUERIES,
  NOT_OFFERED,
  matchServices,
} from "../src/data/serviceSearch.js";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const KEY = env.match(/VITE_FIREBASE_API_KEY=(.+)/)?.[1]?.trim();
const PROJECT = env.match(/VITE_FIREBASE_PROJECT_ID=(.+)/)?.[1]?.trim();
if (!KEY || !PROJECT) { console.error("✗ missing API key / project id in .env"); process.exit(1); }

const res = await fetch(
  `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/services/services_manifest?key=${KEY}`,
  { headers: { Referer: "https://www.prolper.com/" } },
);
if (!res.ok) { console.error(`✗ Firestore read failed: HTTP ${res.status}`); process.exit(1); }
const doc = await res.json();

/* services is a map of id -> service map. Flatten to id -> {title, enabled}.
   Reading the key rather than the inner `id` field: the key is what the apps
   index by, so a mismatch between the two is itself worth catching. */
const manifest = new Map();
const serviceFields = doc.fields?.services?.mapValue?.fields ?? {};
for (const [key, v] of Object.entries(serviceFields)) {
  const f = v.mapValue?.fields ?? {};
  manifest.set(key, {
    title:   f.title?.stringValue ?? "",
    enabled: f.enabled?.booleanValue === true,
    innerId: f.id?.stringValue ?? "",
  });
}
if (manifest.size === 0) {
  console.error("✗ services_manifest has no `services` map — refusing to pass a check that read nothing");
  process.exit(1);
}

const errors = [];
const warnings = [];

/* 1. Every service the website publishes must exist and be bookable. */
for (const s of SERVICES) {
  const m = manifest.get(s.id);
  if (!m) {
    errors.push(`siteContent.js has "${s.id}" — no such key in services_manifest.services`);
    continue;
  }
  if (!m.enabled) {
    /* Not an error any more. The site renders a disabled service as "coming
       soon": the page, its copy and its sitemap entry stay, and only the
       booking funnel closes. Still reported, because it is a business fact
       worth seeing on every build rather than discovering months later. */
    warnings.push(`"${s.id}" is disabled in the manifest — its page stays live and shows "coming soon"`);
  }
  if (m.innerId && m.innerId !== s.id) {
    errors.push(`id mismatch for "${s.id}": manifest key "${s.id}" vs its own id field "${m.innerId}"`);
  }
}

/* 2. A published page with no hand-written copy is a thin page. SERVICE_CONTENT
      falls back silently when RICH has no entry, so this never surfaces on its own. */
for (const s of SERVICES) {
  const c = SERVICE_CONTENT[s.id];
  if (!c?.included?.length && !c?.faqs?.length) {
    errors.push(`"${s.id}" has no RICH entry in src/data/services.js — /service/${s.id} would ship with no "what's included" and no FAQs`);
  }
}

/* 3. Enabled in the manifest but absent from the site: a service we sell and
      never mention. A warning, not an error — the landing page needs copy
      written before it can ship, so this cannot be auto-fixed. */
const published = new Set(SERVICES.map((s) => s.id));
for (const [key, m] of manifest) {
  if (m.enabled && !published.has(key)) {
    warnings.push(`"${key}"${m.title ? ` (${m.title})` : ""} is enabled in the manifest but has no page on the website`);
  }
}

/* 4. Titles drifting apart is a copy inconsistency, not a broken funnel. */
for (const s of SERVICES) {
  const m = manifest.get(s.id);
  if (m?.title && m.title !== s.name) {
    warnings.push(`title differs for "${s.id}": website "${s.name}" vs manifest "${m.title}"`);
  }
}

/* 5. The hero search is a third surface keyed to service ids, and it drifts
      independently of the pages. Three ways it goes wrong: */

// 5a. An alias block for a service the site no longer publishes is dead weight
//     that will silently come back to life if the service is ever restored.
for (const id of Object.keys(SERVICE_ALIASES)) {
  if (!published.has(id)) {
    errors.push(`SERVICE_ALIASES has "${id}" — not in SERVICES, so the block is dead and would reactivate unreviewed`);
  }
}

// 5b. The typewriter animation promises each phrase resolves to something.
//     ServiceSearch now filters the phrases against the live manifest, so a
//     disabled service only costs us a phrase. A phrase matching NOTHING at
//     all is still a mistake in the aliases, and still fails.
for (const q of AUTOTYPE_QUERIES) {
  if (matchServices(q).length === 0) {
    errors.push(`AUTOTYPE_QUERIES phrase "${q}" matches no service at all — check SERVICE_ALIASES, not the manifest`);
  }
}

//     Separately: if too few phrases survive the manifest filter the hero gets
//     repetitive, and if none do it falls back to showing all of them again.
const liveAutotype = AUTOTYPE_QUERIES.filter(
  (q) => matchServices(q).some((s) => manifest.get(s.id)?.enabled),
);
if (liveAutotype.length === 0) {
  errors.push("no AUTOTYPE_QUERIES phrase resolves to a bookable service — the hero would animate only unavailable work");
} else if (liveAutotype.length < 3) {
  warnings.push(`only ${liveAutotype.length} of ${AUTOTYPE_QUERIES.length} hero phrases point at bookable services (${liveAutotype.join(", ")}) — the animation will repeat`);
}

// 5c. NOT_OFFERED short-circuits the alias scan, so a term here beats every
//     alias. If it names a service the manifest has since enabled, the one
//     thing we newly sell is the one thing search refuses to find.
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const enabledNames = new Set();
for (const [key, m] of manifest) {
  if (!m.enabled) continue;
  enabledNames.add(norm(key));
  if (m.title) enabledNames.add(norm(m.title));
}
const publishedNames = new Set();
for (const s of SERVICES) { publishedNames.add(norm(s.id)); publishedNames.add(norm(s.name)); }
for (const term of NOT_OFFERED) {
  if (!enabledNames.has(norm(term))) continue;
  if (publishedNames.has(norm(term))) {
    // There is a page to send them to, and this term is what stops them.
    errors.push(`NOT_OFFERED lists "${term}", but it is enabled AND has a page — search returns "no match" for work we sell and could route`);
  } else {
    // Enabled, but no page exists yet, so removing the term would route the
    // customer nowhere. It has to come out together with the page, not before.
    warnings.push(`NOT_OFFERED lists "${term}", which the manifest has enabled — remove it when the page ships, not before (nowhere to route until then)`);
  }
}

if (errors.length) {
  console.error("✗ the website's services are out of sync with services_manifest:");
  errors.forEach((e) => console.error("   - " + e));
}
if (warnings.length) {
  warnings.forEach((w) => console.warn("⚠ " + w));
}
if (errors.length) process.exit(1);
console.log(`✓ ${SERVICES.length} services in sync with services_manifest (${manifest.size} in the manifest, ${[...manifest.values()].filter((m) => m.enabled).length} enabled)`);
