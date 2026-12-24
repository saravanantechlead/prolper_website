/* ──────────────────────────────────────────────────────────
   Search intelligence for the hero search bar.

   Maps free-text / problem-style queries ("deep clean my condo", "move-out
   clean") to a launched service, so the hero search can suggest the right
   service and route to its page.

   Narrowed to Cleaning in December 2026. matchServices() iterates SERVICES,
   so aliases for a delisted service were already inert — they are deleted
   anyway, because a list that still knows forty words for "painting" reads
   as a service merely switched off rather than one withdrawn.

   Only add aliases for work we ACTUALLY sell. Suggesting a service for
   "fridge not cooling" or "leaky tap" sends the customer down a booking
   funnel no Prolper pro can fulfil — an honest "No exact match" is the
   better outcome.
   Reuses the shared SERVICES list (id, name, icon, accent).
   ────────────────────────────────────────────────────────── */
import { SERVICES } from "./siteContent.js";

/* Keyword aliases per service — lowercase, matched as substrings against the
   query. Keep these to the everyday words customers actually type. */
export const SERVICE_ALIASES = {
  cleaning: [
    "clean", "cleaning", "cleaner", "deep clean", "house clean", "maid",
    "move out", "move-out", "move in", "carpet", "window clean", "office clean",
    "tidy", "housekeeping", "housekeeper", "spring clean", "one off clean",
    "recurring clean", "weekly clean", "biweekly", "airbnb", "end of tenancy",
    "post construction", "oven clean", "bathroom clean", "kitchen clean",
    "apartment clean", "condo clean", "declutter",
    /* Floor care — commercial cleaning work, and the words customers use for
       it. These are the counterpart to "polish"/"wax" being kept OUT of
       NOT_OFFERED: excluded there AND unaliased here, the query would have
       fallen through to "no match" for a job we do sell. */
    "floor", "floors", "floor clean", "polish", "floor polish", "wax",
    "floor wax", "buffing", "strip and wax", "tile and grout", "grout",
    /* Property types offered on the app home screen; the two must agree. */
    "rental property", "turnover", "commercial clean", "commercial space",
  ],
};

/* Work we explicitly do NOT sell. Checked before the alias scan, so a query
   naming one of these returns no match no matter what aliases exist — the
   customer gets "Browse all services" instead of being funnelled into a
   booking no pro can fulfil. Defence-in-depth: it also stops a future
   broad alias from silently reopening this. Word-boundary matched, so "oven"
   is absent on purpose ("clean my oven" is a legitimate Cleaning job).

   The eight trades withdrawn in December 2026 are listed here deliberately.
   Deleting their aliases alone would already yield "no match", but saying it
   outright is the difference between a search that looks broken and one that
   answers the question. Carpet, window and oven stay OFF this list: they are
   cleaning jobs, not the withdrawn trades. */
export const NOT_OFFERED = [
  /* Withdrawn December 2026 — see SITE-CHANGES.md. */
  "handyman", "handy man", "tv mount", "mount tv", "furniture assembly",
  "ikea", "flat pack", "flatpack", "drywall", "odd job", "odd jobs",
  "paint", "painting", "painter", "repaint", "primer", "varnish",
  "pest", "pest control", "exterminator", "ant", "ants", "cockroach",
  "roach", "roaches", "mice", "rodent", "wasp", "wasps", "bed bug",
  "bed bugs", "infestation", "termite", "termites",
  /* "polish" and "wax" are deliberately absent: floor polishing and waxing
     are commercial CLEANING jobs, and listing them would reject a query we
     can actually serve. Same reason "coach" is absent — a coach house is a
     property type here, not a fitness query. */
  "car detailing", "detailing", "detailer", "car wash",
  "pet care", "grooming", "groomer", "dog walking", "dog walker", "pet sitting",
  "cpa", "accountant", "accounting", "tax filing", "bookkeeping",
  "tutor", "tutoring", "math tutor", "lessons",
  "fitness", "personal trainer", "personal training",

  "appliance", "fridge", "refrigerator", "freezer", "washing machine",
  "dishwasher", "furnace", "hvac", "air conditioner", "air conditioning",
  "water heater", "plumber", "plumbing", "faucet", "toilet", "drain",
  "electrician", "electrical", "wiring", "roof", "roofing", "gutter", "eaves",
  "snow removal", "lawn", "landscaping", "mover", "movers", "locksmith",
  "mold", "asbestos",
];
/* "pest control" and "exterminator" came OUT of this list when the Pest
   Control page shipped, and went back in when the service was withdrawn in
   December 2026. The rule that drove both moves: NOT_OFFERED short-circuits
   the alias scan, so a term belongs here exactly when nothing can route it.
   Add on withdrawal, remove on launch — never the other way round, or the
   one service you just enabled answers "we don't offer that". */

const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const isNotOffered = (q) =>
  NOT_OFFERED.some((t) => new RegExp(`\\b${escapeRe(t)}\\b`).test(q));

/* Cycling placeholder phrases for the typewriter animation — real,
   problem-style queries that each resolve to a service above. */
export const AUTOTYPE_QUERIES = [
  "deep clean my house",
  "clean my condo",
  "move-out cleaning",
  "office cleaning",
  "airbnb turnover clean",
  "weekly house cleaning",
];

/* Return the services matching a query, best matches first.
   Empty query → all services (natural browse list). */
export function matchServices(query) {
  const q = (query || "").trim().toLowerCase();
  if (!q) return SERVICES;
  if (isNotOffered(q)) return [];

  const scored = SERVICES.map((s) => {
    const name = s.name.toLowerCase();
    const aliases = SERVICE_ALIASES[s.id] || [];
    let score = 0;
    if (name.startsWith(q)) score = 100;
    else if (name.includes(q)) score = 80;
    // Alias hit: prefer whole-word / prefix alias matches.
    for (const a of aliases) {
      if (a === q) { score = Math.max(score, 90); break; }
      if (a.length < 4) {
        // Whole-word only, or "t1" matches "t1000" and "pt" matches "receipt".
        if (new RegExp(`(^|[^a-z0-9])${a}([^a-z0-9]|$)`).test(q)) score = Math.max(score, 70);
        continue;
      }
      if (a.startsWith(q) || q.startsWith(a)) score = Math.max(score, 70);
      else if (a.includes(q) || q.includes(a)) score = Math.max(score, 50);
    }
    return { s, score };
  }).filter((x) => x.score > 0);

  scored.sort((a, b) => b.score - a.score);
  return scored.map((x) => x.s);
}
