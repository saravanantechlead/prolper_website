/* ──────────────────────────────────────────────────────────
   Verify src/data/cities.js matches Firestore `provinces/ON`.

   The landing pages and the booking gate read different sources: pages come
   from cities.js, the gate reads Firestore. If they drift, we either publish
   a page for a city that refuses bookings, or serve a city with no page.
   This fails the build rather than letting that ship.

   Run: npm run check:cities
   ────────────────────────────────────────────────────────── */
import { readFileSync } from "node:fs";
import { CITIES, CITY_SLUGS } from "../src/data/cities.js";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const KEY = env.match(/VITE_FIREBASE_API_KEY=(.+)/)?.[1]?.trim();
const PROJECT = env.match(/VITE_FIREBASE_PROJECT_ID=(.+)/)?.[1]?.trim();
if (!KEY || !PROJECT) { console.error("✗ missing API key / project id in .env"); process.exit(1); }

const res = await fetch(
  `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/provinces/ON?key=${KEY}`,
  { headers: { Referer: "https://www.prolper.com/" } },
);
if (!res.ok) { console.error(`✗ Firestore read failed: HTTP ${res.status}`); process.exit(1); }
const doc = await res.json();

if (doc.fields?.status?.stringValue !== "enable") {
  console.error("✗ provinces/ON is not status=enable"); process.exit(1);
}

// name -> status, and the dropdown's canonical slug for each name.
const cityStatus = new Map();
for (const v of doc.fields?.cities?.arrayValue?.values ?? []) {
  const f = v.mapValue.fields;
  if (f?.name?.stringValue) cityStatus.set(f.name.stringValue, f.status?.stringValue);
}
const slugByName = new Map();
for (const v of doc.fields?.cities_dropdown?.arrayValue?.values ?? []) {
  const f = v.mapValue.fields;
  if (f?.name?.stringValue && f?.id?.stringValue) slugByName.set(f.name.stringValue, f.id.stringValue);
}

const errors = [];

// 1. Every city we publish a page for must be enabled, with a matching slug.
for (const slug of CITY_SLUGS) {
  const name = CITIES[slug].name;
  const status = cityStatus.get(name);
  if (status === undefined) errors.push(`cities.js has "${name}" (${slug}) — not present in provinces/ON.cities`);
  else if (status !== "enabled") errors.push(`cities.js has "${name}" (${slug}) — but Firestore status is "${status}"; the page would rank then refuse bookings`);
  const canonical = slugByName.get(name);
  if (canonical && canonical !== slug) errors.push(`slug mismatch for "${name}": cities.js "${slug}" vs Firestore "${canonical}"`);
}

// 2. Every enabled city should have a page, or we're serving somewhere unlisted.
const haveName = new Set(CITY_SLUGS.map((s) => CITIES[s].name));
const missing = [...cityStatus].filter(([n, s]) => s === "enabled" && !haveName.has(n)).map(([n]) => n);

if (errors.length) {
  console.error("✗ cities.js is out of sync with Firestore:");
  errors.forEach((e) => console.error("   - " + e));
}
if (missing.length) {
  console.warn(`⚠ enabled in Firestore but no landing page (${missing.length}): ${missing.join(", ")}`);
}
if (errors.length) process.exit(1);
console.log(`✓ ${CITY_SLUGS.length} cities in sync with provinces/ON${missing.length ? ` (${missing.length} enabled without pages)` : ""}`);
