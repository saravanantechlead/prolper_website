/* ──────────────────────────────────────────────────────────
   Search intelligence for the hero search bar.

   Maps free-text / problem-style queries ("mount my TV", "paint my
   bedroom") to one of the 8 launched services, so the hero search can
   suggest the right service and route to its page.

   Only add aliases for work we ACTUALLY sell. Suggesting Handyman for
   "fridge not cooling" or "leaky tap" sends the customer down a booking
   funnel for appliance repair or plumbing, which no Prolper pro offers —
   an honest "No exact match. Browse all services" is the better outcome.
   Reuses the shared SERVICES list (id, name, icon, accent).
   ────────────────────────────────────────────────────────── */
import { SERVICES } from "./siteContent.js";

/* Keyword aliases per service — lowercase, matched as substrings against the
   query. Keep these to the everyday words customers actually type. */
export const SERVICE_ALIASES = {
  handyman: [
    "handyman", "handy man", "tv mount", "mount tv", "mount", "shelf",
    "shelves", "assemble", "assembly", "ikea", "furniture", "door", "lock",
    "drywall", "hole", "hang", "picture", "fixture", "odd job", "odd jobs",
    "home repair", "small repair", "flat pack", "flatpack", "wardrobe", "bed frame",
    "curtain", "blind", "blinds", "towel rail", "handrail", "baseboard", "caulking",
    "weather strip", "cabinet door", "hinge", "handle", "bracket", "anchor",
  ],
  painting: [
    "paint", "painting", "painter", "repaint", "wall colour", "wall color",
    "accent wall", "primer", "trim", "ceiling", "cabinet paint",
    "interior painting", "exterior painting", "wall painting", "room painting",
    "touch up", "touch-up", "feature wall", "baseboards", "stain", "varnish",
    "peeling", "scuff", "patch and paint",
  ],
  "pest-control": [
    "pest", "pests", "pest control", "exterminator", "extermination",
    "ant", "ants", "cockroach", "cockroaches", "roach", "roaches",
    "mouse", "mice", "rat", "rats", "rodent", "rodents", "vermin",
    "wasp", "wasps", "hornet", "hornets", "nest", "bee removal",
    "bed bug", "bed bugs", "bedbug", "bedbugs", "flea", "fleas",
    "spider", "spiders", "silverfish", "earwig", "centipede",
    "infestation", "fumigation", "exterminate", "bug", "bugs", "insect",
    "insects", "termite", "termites",
  ],
  cleaning: [
    "clean", "cleaning", "cleaner", "deep clean", "house clean", "maid",
    "move out", "move-out", "move in", "carpet", "window clean", "office clean",
    "tidy", "housekeeping", "housekeeper", "spring clean", "one off clean",
    "recurring clean", "weekly clean", "biweekly", "airbnb", "end of tenancy",
    "post construction", "oven clean", "bathroom clean", "kitchen clean",
    "apartment clean", "condo clean", "declutter",
  ],
  "car-detailing": [
    "car", "detail", "detailing", "auto", "vehicle", "wash", "polish", "wax",
    "interior clean", "vacuum car", "shampoo seats", "mobile detailing",
    "full detail", "paint correction", "ceramic coating", "engine bay",
    "headlight restoration", "pet hair", "odour", "odor", "car wash",
    "steam clean car", "leather seats",
  ],
  "pet-care": [
    "pet", "dog", "cat", "grooming", "groom", "walk", "walking", "sitting",
    "sitter", "boarding", "bath", "dog walking", "dog walker", "puppy",
    "nail trim", "de-shedding", "deshedding", "mobile grooming", "cat sitting",
    "drop in visit", "pet taxi", "feeding", "litter",
  ],
  "cpa-services": [
    "cpa", "accountant", "accounting", "tax", "taxes", "tax filing",
    "bookkeeping", "payroll", "financial", "gst", "hst", "invoice",
    "t1", "t2", "t4", "cra tax", "self employed", "sole proprietor", "incorporation",
    "corporate tax", "personal tax", "tax return", "year end", "audit",
    "small business accounting", "rrsp",
  ],
  tutor: [
    "tutor", "tutoring", "lesson", "teacher", "math", "science", "english",
    "homework", "exam", "study", "student", "grade", "esl", "french",
    "physics", "chemistry", "biology", "calculus", "algebra", "reading",
    "writing", "ielts", "university", "college", "elementary",
    "high school", "online tutor", "exam prep",
  ],
  "fitness-coach": [
    "fitness", "trainer", "personal trainer", "coach", "gym", "workout",
    "weight loss", "strength", "meal plan", "training", "bootcamp",
    "at home workout", "mobility", "rehab", "postnatal", "senior fitness",
    "muscle", "toning", "cardio", "nutrition", "online coaching",
  ],
};

/* Work we explicitly do NOT sell. Checked before the alias scan, so a query
   naming one of these returns no match no matter what aliases exist — the
   customer gets "Browse all services" instead of being funnelled into a
   Handyman booking no pro can fulfil. Defence-in-depth: it also stops a future
   broad alias from silently reopening this. Word-boundary matched, so "oven"
   is absent on purpose ("clean my oven" is a legitimate Cleaning job). */
export const NOT_OFFERED = [
  "appliance", "fridge", "refrigerator", "freezer", "washing machine",
  "dishwasher", "furnace", "hvac", "air conditioner", "air conditioning",
  "water heater", "plumber", "plumbing", "faucet", "toilet", "drain",
  "electrician", "electrical", "wiring", "roof", "roofing", "gutter", "eaves",
  "snow removal", "lawn", "landscaping", "mover", "movers", "locksmith",
  "mold", "asbestos",
];
/* "pest control" and "exterminator" were here until the Pest Control page
   shipped. NOT_OFFERED short-circuits the alias scan, so while they were
   listed, searching for the one service we had newly enabled returned "we
   don't offer that". They come out together with the page, never before it —
   without somewhere to route, "no match" is the more honest answer. */

const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const isNotOffered = (q) =>
  NOT_OFFERED.some((t) => new RegExp(`\\b${escapeRe(t)}\\b`).test(q));

/* Cycling placeholder phrases for the typewriter animation — real,
   problem-style queries that each resolve to a service above. */
export const AUTOTYPE_QUERIES = [
  "fix my furniture",
  "paint my bedroom",
  "deep clean my house",
  "get rid of ants",
  "detail my car",
  "groom my dog",
  "tax filing help",
  "math tutor for my kid",
  "personal trainer",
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
