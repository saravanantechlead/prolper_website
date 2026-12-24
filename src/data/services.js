/* ──────────────────────────────────────────────────────────
   Per-service content for the /service/:id landing pages.
   Copy here is service-area-wide; the city-specific angle comes from cities.js
   and is layered on by ServiceLanding for /service/:id/:city.
   This is STATIC (bundled) so the pages are SEO-rich and can be
   pre-rendered to static HTML without a Firestore read.
   Reuses the shared SERVICES list (name, icon, accent, image).
   ────────────────────────────────────────────────────────── */
import { SERVICES } from "./siteContent.js";

/* id → rich content: category (badge + grouping), intro (meta + hero),
   what's included, and FAQs (also emitted as FAQ structured data). */
/* Narrowed to Cleaning in December 2026 alongside SERVICES. These entries are
   keyed by service id and merged in by SERVICE_CONTENT below, which iterates
   SERVICES -- so an entry for a service no longer in that list is dead weight
   that only invites someone to re-add the service by accident. */
const RICH = {
  cleaning: {
    category: "Home services",
    intro:
      "Book house and office cleaning in Mississauga you can rely on. Match with a rated local cleaner for a one-off deep clean or a regular schedule, and pay securely in the app.",
    /* Snippet-length copy for <meta name="description">; `intro` above is
       on-page body text and runs past what Google will show. */
    metaDescription:
      "Book house and office cleaning in Mississauga — a one-off deep clean or a regular schedule. Rated locals, pay in-app.",
    included: [
      "Standard & deep cleaning",
      "Kitchen & bathroom cleaning",
      "Move-in / move-out cleans",
      "Office & workspace cleaning",
      "Recurring weekly or monthly plans",
      "Eco-friendly options on request",
    ],
    faqs: [
      { q: "How much does house cleaning cost in Mississauga?", a: "It depends on home size and whether it's a standard or deep clean. You'll see an upfront estimate before you book." },
      { q: "Can I book a recurring cleaner?", a: "Yes. You can arrange a one-off clean or set up a regular weekly, bi-weekly or monthly schedule with your pro." },
      { q: "Do cleaners bring supplies?", a: "Many bring their own supplies and equipment — confirm with your matched cleaner in-chat before the visit." },
      { q: "Is payment secure?", a: "Yes, you pay securely in the Prolper app after the clean is agreed. No cash needed." },
      { q: "Is there a house cleaner near me?", a: "We serve Mississauga, including Port Credit, Streetsville, Erin Mills, City Centre, Meadowvale and Lorne Park. Enter your address when you book and we'll confirm your area instantly." },
      { q: "Can I book a move-out or move-in clean?", a: "Yes — end-of-tenancy, move-out and move-in cleans are among the most common bookings. Mention it when you describe the job so your cleaner can quote for the extra depth." },
    ],
  },
};

/* Merge shared SERVICES fields (name, icon, accent, img) with the rich content. */
export const SERVICE_CONTENT = SERVICES.reduce((acc, s) => {
  const rich = RICH[s.id] || {};
  acc[s.id] = {
    id: s.id,
    title: s.name,
    icon: s.icon,
    accent: s.accent,
    img: s.img,
    category: rich.category || "Local services",
    intro: rich.intro || s.desc,
    metaDescription: rich.metaDescription || rich.intro || s.desc,
    included: rich.included || [],
    faqs: rich.faqs || [],
  };
  return acc;
}, {});

export const ALL_SERVICE_IDS = SERVICES.map((s) => s.id);

/* Up to `n` other services to cross-link (internal linking for SEO). */
export const relatedServices = (id, n = 4) =>
  ALL_SERVICE_IDS.filter((sid) => sid !== id)
    .slice(0, n)
    .map((sid) => SERVICE_CONTENT[sid]);
