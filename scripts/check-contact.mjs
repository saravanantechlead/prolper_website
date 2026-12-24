/* ──────────────────────────────────────────────────────────
   Fails the build if index.html's contact details have drifted from
   src/data/contact.js.

   Why this exists: the phone number lived in three places behind nothing but
   a code comment saying "if one changes, change all three". In December 2026
   it changed, and the comment did exactly as much as a comment can. Two of
   the three are now real imports; index.html cannot import a JS constant, so
   that last copy is checked here instead.

   Run by `npm run build:prod`. To change a number, edit src/data/contact.js
   and index.html together — this will tell you if you forgot the second one.
   ────────────────────────────────────────────────────────── */
import { readFileSync } from "node:fs";
import { EMAIL, PHONE_SCHEMA } from "../src/data/contact.js";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

/* Every `"telephone": "..."` and `"email": "..."` in the structured data.
   Counting them matters as much as matching them: there are two Organization
   blocks, and an edit that fixes one and misses the other is the exact
   failure this guards. */
const phones = [...html.matchAll(/"telephone"\s*:\s*"([^"]+)"/g)].map((m) => m[1]);
const emails = [...html.matchAll(/"email"\s*:\s*"([^"]+)"/g)].map((m) => m[1]);

const problems = [];

if (phones.length === 0) {
  problems.push('no "telephone" found in index.html — did the schema markup move?');
}
for (const p of phones) {
  if (p !== PHONE_SCHEMA) {
    problems.push(`index.html telephone "${p}" !== contact.js PHONE_SCHEMA "${PHONE_SCHEMA}"`);
  }
}
for (const e of emails) {
  if (e !== EMAIL) {
    problems.push(`index.html email "${e}" !== contact.js EMAIL "${EMAIL}"`);
  }
}

/* The old number, hardcoded, so a copy-paste from an archived file or an old
   branch cannot quietly reintroduce it. */
const RETIRED = ["226-971-2195", "(226) 971-2195", "2269712195"];
for (const old of RETIRED) {
  if (html.includes(old)) {
    problems.push(`index.html still contains the retired number "${old}"`);
  }
}

if (problems.length) {
  console.error("✗ contact details out of sync:");
  for (const p of problems) console.error("   - " + p);
  console.error("\n  Fix: edit src/data/contact.js AND index.html to match.");
  process.exit(1);
}

console.log(
  `✓ contact details in sync — ${phones.length} telephone, ` +
    `${emails.length} email entr${emails.length === 1 ? "y" : "ies"} ` +
    `match src/data/contact.js`
);
