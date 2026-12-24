/* ──────────────────────────────────────────────────────────
   Local FAQ engine for the chat helper.

   Runs BEFORE we give up and send someone to the contact form, and is the
   whole assistant if Firebase AI Logic is unavailable (not yet enabled, over
   quota, offline, blocked). Deterministic and offline: every answer here is
   written by us, so it can't invent a price or a service.

   Order the helper tries: Gemini -> this -> contact form. "I don't know" is
   only correct once all three questions below come back empty:
     - is it about a city we serve?
     - is it about one of our 8 services?
     - does it match a published FAQ?
   ────────────────────────────────────────────────────────── */
import { SERVICE_CONTENT, ALL_SERVICE_IDS } from "./services.js";
import { CITIES, CITY_SLUGS, CITY_BY_NAME, SERVICE_AREA_LABEL, RETIRED_CITY_SLUGS } from "./cities.js";
import { matchServices, NOT_OFFERED } from "./serviceSearch.js";

/* Hand-written answers for the things people ask that aren't service-specific.
   `keywords` are matched as whole words; `must` (when present) requires at
   least one of those words too, which keeps "how do I pay" from also firing
   the pricing answer. */
export const GENERAL_FAQS = [
  {
    id: "how-booking-works",
    keywords: ["book", "booking", "process", "steps", "start", "request", "works"],
    a: "Pick a service, enter your address and a time window, describe the job, and verify your mobile number. Up to 3 local pros then respond with an estimate, and you confirm the one you want in the Prolper app. Requesting online is free.",
    link: { label: "Start a booking", to: "/book" },
  },
  {
    id: "pricing",
    keywords: ["cost", "costs", "price", "prices", "pricing", "quote", "estimate", "rate", "rates", "charge", "expensive", "cheap", "much", "how much", "afford"],
    a: "There's no fixed price list — your matched pro sends an upfront estimate before you confirm anything, so you always agree the price first. Requesting a booking is free, and you only pay once you've accepted an estimate.",
  },
  {
    id: "payment",
    keywords: ["pay", "payment", "payments", "paid", "card", "cash", "invoice", "billing", "deposit"],
    a: "Payment is handled securely inside the Prolper app once you've agreed the estimate — no cash, and no chasing invoices. Nothing is charged on the website.",
  },
  {
    id: "coverage",
    keywords: ["city", "cities", "area", "areas", "cover", "covered", "serve", "serves", "servicing", "location", "locations", "near me", "gta", "ontario", "where", "available", "operate", "operating"],
    a: `We currently cover ${SERVICE_AREA_LABEL}, including Port Credit, Streetsville, Erin Mills, City Centre, Meadowvale and Lorne Park. Tell me your address and I'll confirm.`,
    link: { label: "Browse all services", to: "/services" },
  },
  {
    id: "timing",
    keywords: ["soon", "today", "tomorrow", "morning", "afternoon", "slot", "slots", "schedule", "availability", "same-day", "weekend"],
    a: "You can request a slot from today up to 30 days ahead, in one of two windows: 9 AM–1 PM or 1 PM–5 PM. The morning window closes for tomorrow once it's past noon today. How fast a pro responds depends on their availability.",
    link: { label: "Start a booking", to: "/book" },
  },
  {
    id: "app",
    keywords: ["app", "download", "install", "ios", "android", "iphone", "play store"],
    a: "You can request a booking right here on the website, then finish it in the Prolper app — sign in with the same mobile number you verified and your request is waiting for you. The app is free on iOS and Android.",
    link: { label: "Get the app", to: "/app" },
  },
  {
    id: "trust",
    keywords: ["rated", "rating", "ratings", "review", "reviews", "trust", "trusted", "vetted", "safe", "insured", "background", "pros", "reliable"],
    a: "Every pro on Prolper is rated by the customers they've worked for, and you can see those ratings before you choose. You chat or call before confirming, so nothing is booked until you're comfortable.",
  },
  {
    id: "become-pro",
    keywords: ["provider", "join", "partner", "signup", "sign up", "hiring", "become a pro", "work for"],
    a: "Pros join free with no monthly fees — you get matched with local customers, set your own schedule, and get paid securely in-app.",
    link: { label: "Become a pro", to: "/become-a-provider" },
  },
  {
    id: "about",
    keywords: ["what is prolper", "about prolper", "who are you", "what does prolper do", "how does prolper work", "marketplace"],
    a: `Prolper is a marketplace that matches you with rated local pros across ${SERVICE_AREA_LABEL}. You request a job online or in the app, up to 3 local pros respond with an upfront estimate, and you pay securely in-app once the work is agreed and done.`,
    link: { label: "Browse all services", to: "/services" },
  },
  {
    id: "services-list",
    keywords: ["services", "service", "offer", "offers", "categories", "category", "types"],
    a: `We currently offer ${ALL_SERVICE_IDS.length} services across ${SERVICE_AREA_LABEL}: ` +
       ALL_SERVICE_IDS.map((id) => SERVICE_CONTENT[id].title).join(", ") + ".",
    link: { label: "Browse all services", to: "/services" },
  },
  {
    id: "change-booking",
    keywords: ["cancel", "reschedule", "modify", "existing", "my booking", "amend", "refund"],
    a: "I can't see or change an existing booking from here — that all lives in the Prolper app, under your bookings. If you can't get it sorted there, the contact form on the home page reaches a human.",
  },
];

/* Service FAQs, flattened from the published landing-page content so the chat
   and the service pages can never give different answers. */
const SERVICE_FAQS = ALL_SERVICE_IDS.flatMap((id) =>
  SERVICE_CONTENT[id].faqs.map((f) => ({
    id: `${id}-faq`,
    serviceId: id,
    question: f.q,
    a: f.a,
    link: { label: `See ${SERVICE_CONTENT[id].title}`, to: `/service/${id}` },
  }))
);

/* Ontario cities that are disabled in provinces/ON, plus Ontario outside the
   service area.
   Kept as a denylist rather than "any city not in CITIES" because prose
   mentioning a served city in passing is fine. */
const SERVED = new Set(CITY_SLUGS.map((s) => CITIES[s].name.toLowerCase()));

/* Filtered against the live city list on purpose. Hamilton, Guelph, Kitchener,
   Cambridge and Waterloo sat on these denylists AFTER they became served
   cities, so enabling a city must never be able to leave a stale "no" behind. */
const UNSERVED = [
  /* Cities we served until October 2026. They are the dangerous ones: the
     Firestore FAQs still contain answers written when Toronto and the rest
     were live, and without them here those answers would publish unchallenged
     and promise coverage that the booking gate refuses. Derived from the
     retired list so a city coming back cannot leave a stale "no" behind. */
  ...RETIRED_CITY_SLUGS.map((s) => s.replace(/-/g, " ")),
  "hamilton", "guelph", "kitchener", "waterloo", "cambridge", "barrie",
  "st. catharines", "st catharines", "niagara", "ottawa", "windsor",
  "kingston", "peterborough", "brantford",
].filter((c) => !SERVED.has(c));

/* Claims of a far larger catalogue than we actually run. */
const OVERCLAIM = [/\b\d{2,}\+?\s*(service\s*)?categories\b/i, /\bevery service\b/i];

export function contradictsSite(question, answer) {
  const t = `${question} ${answer}`.toLowerCase();
  const reasons = [];

  for (const term of NOT_OFFERED) {
    if (new RegExp(`(^|[^a-z])${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z])`).test(t)) {
      reasons.push(`names "${term}", which we don't sell`);
      break;
    }
  }
  for (const city of UNSERVED) {
    if (!SERVED.has(city) && new RegExp(`(^|[^a-z])${city.replace(/\./g, "\\.")}(?![a-z])`).test(t)) {
      reasons.push(`claims coverage in ${city}`);
      break;
    }
  }
  for (const re of OVERCLAIM) {
    if (re.test(t)) { reasons.push("overstates the size of the catalogue"); break; }
  }
  return reasons;
}

const STOP = new Set(["a","an","the","is","are","do","does","did","i","you","we","my","me","to","of","in","on","for","and","or","it","this","that","can","could","would","should","what","how","much","there","have","has","with","get","got","any","be","am","was","if","at","from","your","yours","about","need"]);
const words = (t) => (t || "").toLowerCase().match(/[a-z']+/g) || [];
const content = (t) => words(t).filter((w) => w.length > 2 && !STOP.has(w));

/** Which served city (if any) the question names. */
export function cityInQuery(text) {
  const t = (text || "").toLowerCase();
  for (const slug of CITY_SLUGS) {
    const name = CITIES[slug].name.toLowerCase();
    if (new RegExp(`(^|[^a-z])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z])`).test(t)) {
      return CITIES[slug];
    }
  }
  return null;
}

/* Cities we deliberately don't serve yet, so "do you cover Hamilton?" gets a
   straight no instead of falling through to the generic coverage answer. */
const KNOWN_UNSERVED = [
  ...RETIRED_CITY_SLUGS.map((s) => s.replace(/-/g, " ")),
  "hamilton","kitchener","cambridge","waterloo","guelph","brantford","barrie",
  "ottawa","london","windsor","niagara","st catharines","kingston","peterborough",
].filter((c) => !SERVED.has(c));

export function unservedCityInQuery(text) {
  const t = (text || "").toLowerCase();
  return KNOWN_UNSERVED.find((c) => new RegExp(`(^|[^a-z])${c}(?![a-z])`).test(t)) || null;
}

/**
 * Best local answer for a question, or null if we genuinely don't know.
 * Returns { a, link } so the caller can render it exactly like an AI reply.
 */
/**
 * Best local answer for a question, or null if we genuinely don't know.
 *
 * `remote` is the Firestore `faqs` set (see remoteFaqs.js) — the team's own
 * operational answers about cancellations, OTP, invoices and so on, which the
 * static content doesn't cover. They're searched alongside the written ones
 * but scored BELOW the general answers here, because these are generated from
 * the live service and city lists and are the ones guaranteed to be current.
 */
export function answerFromFaq(text, remote = []) {
  const q = (text || "").trim();
  if (!q) return null;
  const toks = new Set(content(q));
  if (!toks.size) return null;

  const city = cityInQuery(q);
  const unserved = unservedCityInQuery(q);
  const svc = matchServices(q)[0];

  // 1. A named city is the most specific thing we can answer, and the most
  //    common pre-booking question. Pair it with the service when we have one.
  if (city) {
    const s = svc ? SERVICE_CONTENT[svc.id] : null;
    return {
      a: s
        ? `Yes — we cover ${city.name}, and ${s.title} is one of our services there. ${city.context}`
        : `Yes, we cover ${city.name}. ${city.context}`,
      link: s
        ? { label: `Book ${s.title} in ${city.name}`, to: `/book/${s.id}` }
        : { label: `See services in ${city.name}`, to: "/services" },
    };
  }
  if (unserved) {
    const nice = unserved.replace(/\b\w/g, (m) => m.toUpperCase());
    return {
      a: `We're not in ${nice} yet — right now we cover ${SERVICE_AREA_LABEL} only. Get the app and we'll let you know when we launch in your area.`,
      link: { label: "Get the app", to: "/app" },
    };
  }

  // 2. Asked about work we don't sell? Say so outright. Falling through to a
  //    generic answer here is how a customer ends up booking a cleaner for a
  //    burst pipe, which is the exact failure we removed from the search box.
  // Term -> the category a customer would recognise, so we say "we don't offer
  // appliance repair" rather than the literal "we don't offer fridge".
  const NOT_SOLD_LABEL = {
    fridge: "appliance repair", refrigerator: "appliance repair", freezer: "appliance repair",
    "washing machine": "appliance repair", dishwasher: "appliance repair", appliance: "appliance repair",
    furnace: "heating or HVAC work", hvac: "heating or HVAC work",
    "air conditioner": "air-conditioning work", "air conditioning": "air-conditioning work",
    "water heater": "water-heater work",
    plumber: "plumbing", faucet: "plumbing", toilet: "plumbing", drain: "plumbing",
    electrician: "electrical work", electrical: "electrical work", wiring: "electrical work",
    gutter: "roofing or eavestrough work", eaves: "roofing or eavestrough work",
    roof: "roofing", roofing: "roofing", mover: "moving help", movers: "moving help",
    locksmith: "locksmithing", "pest control": "pest control", exterminator: "pest control",
    mold: "mould remediation", asbestos: "asbestos removal",
    lawn: "lawn care", landscaping: "landscaping", "snow removal": "snow removal",

    /* Withdrawn December 2026. Labelled so the reply reads as a category
       ("we no longer offer painting") rather than echoing the customer's
       word back at them ("we no longer offer varnish"). */
    handyman: "handyman work", "handy man": "handyman work",
    "tv mount": "handyman work", "mount tv": "handyman work",
    "furniture assembly": "furniture assembly", ikea: "furniture assembly",
    "flat pack": "furniture assembly", flatpack: "furniture assembly",
    drywall: "handyman work", "odd job": "handyman work", "odd jobs": "handyman work",
    paint: "painting", painting: "painting", painter: "painting",
    repaint: "painting", primer: "painting", varnish: "painting",
    pest: "pest control", ant: "pest control", ants: "pest control",
    cockroach: "pest control", roach: "pest control", roaches: "pest control",
    mice: "pest control", rodent: "pest control", wasp: "pest control",
    wasps: "pest control", "bed bug": "pest control", "bed bugs": "pest control",
    infestation: "pest control", termite: "pest control", termites: "pest control",
    "car detailing": "car detailing", detailing: "car detailing",
    detailer: "car detailing", "car wash": "car detailing",
    "pet care": "pet care", grooming: "pet grooming", groomer: "pet grooming",
    "dog walking": "pet care", "dog walker": "pet care", "pet sitting": "pet care",
    cpa: "accounting", accountant: "accounting", accounting: "accounting",
    "tax filing": "accounting", bookkeeping: "accounting",
    tutor: "tutoring", tutoring: "tutoring", "math tutor": "tutoring",
    lessons: "tutoring",
    fitness: "fitness coaching", "personal trainer": "fitness coaching",
    "personal training": "fitness coaching",
  };

  /* Services Prolper USED to sell. "We don't offer it yet" is wrong for these
     — it was bookable, and a customer who used it before will notice. They
     get "no longer" instead. */
  const WITHDRAWN = new Set([
    "handyman work", "furniture assembly", "painting", "pest control",
    "car detailing", "pet care", "pet grooming", "accounting", "tutoring",
    "fitness coaching",
  ]);
  const notSold = NOT_OFFERED.find((t) =>
    new RegExp(`(^|[^a-z])${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z])`).test(q.toLowerCase())
  );
  if (notSold) {
    const label = NOT_SOLD_LABEL[notSold] || notSold;
    const a = WITHDRAWN.has(label)
      ? `We no longer offer ${label} on Prolper — sorry. Prolper is now cleaning only, across ${SERVICE_AREA_LABEL}.`
      : `We don't offer ${label} on Prolper yet — sorry. Here's everything we do cover across ${SERVICE_AREA_LABEL}.`;
    return {
      a,
      link: { label: "Browse all services", to: "/services" },
    };
  }

  // 3. Score the written FAQs. General answers are weighted above the
  //    per-service ones: someone asking "how much does a deep clean cost"
  //    wants the pricing policy, not the Cleaning page's blurb.
  let best = null;
  const consider = (score, entry) => {
    if (score > 0 && (!best || score > best.score)) best = { score, ...entry };
  };

  const lower = q.toLowerCase();
  for (const f of GENERAL_FAQS) {
    let score = 0;
    for (const k of f.keywords) {
      if (k.includes(" ")) { if (lower.includes(k)) score += 4; }
      else if (toks.has(k)) score += 3;
    }
    consider(score, { a: f.a, link: f.link });
  }

  for (const f of SERVICE_FAQS) {
    const qt = new Set(content(f.question));
    let overlap = 0;
    for (const t of toks) if (qt.has(t)) overlap++;
    // Needs real overlap with the FAQ's own wording, not one incidental word.
    if (overlap >= 2) consider(overlap * 2, { a: f.a, link: f.link });
  }

  for (const f of remote) {
    const qt = new Set(content(f.question));
    if (!qt.size) continue;
    let overlap = 0;
    for (const t of toks) if (qt.has(t)) overlap++;
    if (overlap < 2) continue;
    // Normalised by question length, so a short precise question ("Can I
    // delete my account?") beats a long one that happens to share two words.
    const coverage = overlap / qt.size;
    consider(overlap * 2 + Math.round(coverage * 4), { a: f.answer, link: null });
  }

  // 4. A recognised service with no confident FAQ hit still beats the
  //    contact form — we can at least describe the service and ask for a city.
  if ((!best || best.score < 3) && svc) {
    const s2 = SERVICE_CONTENT[svc.id];
    return {
      a: `${s2.intro} Tell me your city and I'll confirm we cover it.`,
      link: { label: `Book ${s2.title}`, to: `/book/${s2.id}` },
    };
  }

  // Below this the "match" is one stray keyword — worse than admitting we
  // don't know, because a confidently wrong answer costs us the booking.
  if (!best || best.score < 3) return null;
  return { a: best.a, link: best.link };
}
