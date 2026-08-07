/* ──────────────────────────────────────────────────────────
   Search intelligence for the hero search bar.

   Maps free-text / problem-style queries ("fridge not cooling",
   "mount my TV") to one of the 8 launched services, so the hero
   search can suggest the right service and route to its page.
   Reuses the shared SERVICES list (id, name, icon, accent).
   ────────────────────────────────────────────────────────── */
import { SERVICES } from "./siteContent";

/* Keyword aliases per service — lowercase, matched as substrings against the
   query. Keep these to the everyday words customers actually type. */
export const SERVICE_ALIASES = {
  handyman: [
    "handyman", "handy man", "fridge", "appliance", "tv mount", "mount tv",
    "mount", "shelf", "shelves", "leak", "leaky", "tap", "faucet", "assemble",
    "assembly", "ikea", "furniture", "door", "lock", "drywall", "hole", "hang",
    "picture", "fixture", "repair", "fix", "broken", "install",
  ],
  painting: [
    "paint", "painting", "painter", "repaint", "wall colour", "wall color",
    "accent wall", "primer", "trim", "ceiling", "cabinet paint",
  ],
  cleaning: [
    "clean", "cleaning", "cleaner", "deep clean", "house clean", "maid",
    "move out", "move-out", "move in", "carpet", "window clean", "office clean",
    "tidy",
  ],
  "car-detailing": [
    "car", "detail", "detailing", "auto", "vehicle", "wash", "polish", "wax",
    "interior clean", "vacuum car", "shampoo seats",
  ],
  "pet-care": [
    "pet", "dog", "cat", "grooming", "groom", "walk", "walking", "sitting",
    "sitter", "boarding", "bath",
  ],
  "cpa-services": [
    "cpa", "accountant", "accounting", "tax", "taxes", "tax filing",
    "bookkeeping", "payroll", "financial", "gst", "hst", "invoice",
  ],
  tutor: [
    "tutor", "tutoring", "lesson", "teacher", "math", "science", "english",
    "homework", "exam", "study", "student", "grade",
  ],
  "fitness-coach": [
    "fitness", "trainer", "personal trainer", "coach", "gym", "workout",
    "weight loss", "strength", "meal plan", "training",
  ],
};

/* Cycling placeholder phrases for the typewriter animation — real,
   problem-style queries that each resolve to a service above. */
export const AUTOTYPE_QUERIES = [
  "fridge not cooling",
  "paint my bedroom",
  "deep clean my house",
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

  const scored = SERVICES.map((s) => {
    const name = s.name.toLowerCase();
    const aliases = SERVICE_ALIASES[s.id] || [];
    let score = 0;
    if (name.startsWith(q)) score = 100;
    else if (name.includes(q)) score = 80;
    // Alias hit: prefer whole-word / prefix alias matches.
    for (const a of aliases) {
      if (a === q) { score = Math.max(score, 90); break; }
      if (a.startsWith(q) || q.startsWith(a)) score = Math.max(score, 70);
      else if (a.includes(q) || q.includes(a)) score = Math.max(score, 50);
    }
    return { s, score };
  }).filter((x) => x.score > 0);

  scored.sort((a, b) => b.score - a.score);
  return scored.map((x) => x.s);
}
