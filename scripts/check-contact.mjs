/* ──────────────────────────────────────────────────────────
   Fails the build if index.html's hardcoded content has drifted from the
   data modules: the contact details in src/data/contact.js, and the service
   catalogue in src/data/siteContent.js.

   Why this exists: the phone number lived in three places behind nothing but
   a code comment saying "if one changes, change all three". In December 2026
   it changed, and the comment did exactly as much as a comment can. Two of
   the three are now real imports; index.html cannot import a JS constant, so
   that last copy is checked here instead.

   Run by `npm run build:prod`. To change a number, edit src/data/contact.js
   and index.html together — this will tell you if you forgot the second one.

   The service check was added on 25 December 2026 after exactly that failure.
   The site was narrowed to Cleaning: SERVICES, the RICH blocks, the search
   aliases, the FAQs, the routes, the sitemap and 16 redirects were all done,
   every script passed, and the site shipped — still advertising eight
   withdrawn trades to crawlers, because index.html carries its own `keywords`
   meta and its own schema.org hasOfferCatalog, and neither derives from
   SERVICES. Nothing checked them, so nothing caught it.

   The lesson generalises: index.html is the one file that cannot import a JS
   constant, so every hardcoded thing in it needs a check here or it will
   silently outlive the change that was supposed to update it.
   ────────────────────────────────────────────────────────── */
import { readFileSync } from "node:fs";
import { PHONE_SCHEMA } from "../src/data/contact.js";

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
/* The email is no longer allowed ANYWHERE in index.html. It used to be checked
   for equality against contact.js EMAIL; on 30 December 2026 the address came
   off the website entirely (Shirish: "in place of email (contact us), just the
   form to be submitted"), so the rule inverted — any occurrence is now a
   failure, not a mismatch.

   This is the same shape as the RETIRED phone check below, and for the same
   reason: the thing being guarded is a value that should no longer exist, so
   the check cannot be derived from the content it is checking. */
for (const e of emails) {
  problems.push(
    `index.html still carries an "email" property ("${e}") — the website ` +
      "takes written enquiries through the contact form only. Remove it from " +
      "the schema.org Organization and ContactPoint blocks."
  );
}
if (/mailto:/i.test(html)) {
  problems.push('index.html contains a "mailto:" link — use /contact instead.');
}
if (/contact@prolper\.com/i.test(html)) {
  problems.push("index.html mentions contact@prolper.com — it must not appear on the website.");
}

/* The old number, hardcoded, so a copy-paste from an archived file or an old
   branch cannot quietly reintroduce it. */
const RETIRED = ["226-971-2195", "(226) 971-2195", "2269712195"];
for (const old of RETIRED) {
  if (html.includes(old)) {
    problems.push(`index.html still contains the retired number "${old}"`);
  }
}

/* Withdrawn trades must not appear anywhere in index.html — not in the
   keywords meta, not in the offer catalog, not in a stray comment. Listed
   literally rather than derived from SERVICES, for the same reason the retired
   phone number is: the point is to catch a value that should no longer exist,
   and deriving the check from the same source as the content would make it
   pass whenever the content is wrong in both places at once. */
const WITHDRAWN_TRADES = [
  "handyman", "painting", "pest control", "pest-control",
  "car detailing", "car-detailing", "dog grooming", "pet care", "pet-care",
  "tutor", "cpa", "fitness coach", "fitness-coach", "personal trainer",
];
/* index.html AND site.webmanifest. The manifest was missed in the December
   narrowing for the same reason index.html was: it is static, nothing derives
   it from SERVICES, and no script read it. Its description is what a visitor
   sees when installing the site as an app.

   Deliberately NOT checked: the JS bundle. serviceSearch.js and faqAnswers.js
   must name the withdrawn trades so the search can answer "we no longer offer
   handyman" instead of drawing a blank. Finding those words in dist/assets is
   correct; finding them in a static file is not. */
const manifest = readFileSync(
  new URL("../public/site.webmanifest", import.meta.url),
  "utf8"
);
for (const [label, body] of [["index.html", html], ["site.webmanifest", manifest]]) {
  const haystack = body.toLowerCase();
  for (const trade of WITHDRAWN_TRADES) {
    if (haystack.includes(trade)) {
      problems.push(
        `${label} still mentions the withdrawn service "${trade}" — ` +
          "check the title, the keywords/og/twitter metas, the schema.org " +
          "hasOfferCatalog and the manifest description"
      );
    }
  }
}

if (problems.length) {
  console.error("✗ contact details out of sync:");
  for (const p of problems) console.error("   - " + p);
  console.error("\n  Fix: edit src/data/contact.js AND index.html to match.");
  process.exit(1);
}

console.log(
  `✓ index.html in sync — ${phones.length} telephone entr` +
    `${phones.length === 1 ? "y" : "ies"} match src/data/contact.js; ` +
    "no email address, no withdrawn services present"
);
