/* ──────────────────────────────────────────────────────────
   Generate public/llms.txt from the route data.

   llms.txt is a PROPOSED convention (Sept 2024), not a standard. As of this
   writing no major AI provider reads it in production at meaningful volume:
   Google has said no Search system acts on it, OpenAI documents robots.txt for
   crawler control, and Anthropic recommends publishing one while Claude does
   not crawl it. It costs nothing and may pay off if that changes — but nothing
   downstream should depend on it.

   Derived from the same modules as the router, sitemap and prerenderer so the
   four can't disagree. City URLs are described by their pattern rather than
   listed: 8 services x 19 cities is 152 links, which is a sitemap's job, not a
   summary's.

   Run: npm run gen:llms   (build:prod runs it automatically)
   ────────────────────────────────────────────────────────── */
import { writeFileSync } from "node:fs";
import { SERVICE_CONTENT } from "../src/data/services.js";
import { CITIES, CITY_SLUGS, SERVICE_AREA_LABEL } from "../src/data/cities.js";
import { LOCAL_SERVICE_IDS } from "../src/data/neighborhoods.js";

const SITE = "https://www.prolper.com";

/* First sentence of a service intro — enough to say what it is. */
const summarize = (text) => {
  const first = String(text || "").split(/(?<=\.)\s/)[0].trim();
  return first.replace(/\s+/g, " ");
};

const services = Object.values(SERVICE_CONTENT);
const cityNames = CITY_SLUGS.map((s) => CITIES[s].name);

const lines = [
  "# Prolper",
  "",
  `> Prolper is a service marketplace that matches customers with rated local`,
  `> professionals across ${SERVICE_AREA_LABEL}. Request a job, receive up to`,
  `> three responses with upfront estimates, chat or call the pro, and pay`,
  `> securely in-app once the work is agreed and done. Booking runs on the web`,
  `> and in the Prolper iOS and Android apps; pros use the Prolper Pro app.`,
  "",
  "## Services",
  "",
  ...services.map((s) => `- [${s.title}](${SITE}/service/${s.id}): ${summarize(s.intro)}`),
  "",
  "## Service area",
  "",
  `Prolper serves ${cityNames.join(", ")}, including the neighbourhoods below.`,
  "",
  `Each of these services has a per-city page at \`/service/{service}/{city}\`,`,
  `for example ${SITE}/service/cleaning/port-credit. Area pages exist for:`,
  `${LOCAL_SERVICE_IDS.join(", ")}.`,
  "",
  "## Key pages",
  "",
  `- [All services](${SITE}/services): Every service category with pricing context and FAQs`,
  `- [Service areas](${SITE}/locations): Every city and neighbourhood served, with links to each`,
  `- [Book a service](${SITE}/book): The booking flow — service, address, date, contact`,
  `- [Become a provider](${SITE}/become-a-provider): How pros join, get matched and get paid`,
  `- [Get the app](${SITE}/app): iOS and Android download links for the customer app`,
  `- [Contact](${SITE}/contact): Email, phone and a message form for support`,
  "",
  "## Policies",
  "",
  `- [Terms](${SITE}/legal/terms): Customer and provider terms of use`,
  `- [Privacy policy](${SITE}/privacy-policy): How Prolper handles personal data`,
  "",
  "## Optional",
  "",
  `- [Full URL list](${SITE}/sitemap.xml): Every indexable page, including all city pages`,
  "",
];

writeFileSync(new URL("../public/llms.txt", import.meta.url), lines.join("\n"));
console.log(
  `✓ llms.txt — ${services.length} services, ${CITY_SLUGS.length} city → public/llms.txt`,
);
