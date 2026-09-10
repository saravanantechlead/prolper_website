/* ──────────────────────────────────────────────────────────
   CENTRALIZED SITE CONTENT — swap these for your own Prolper
   photos anytime. Every image below is a royalty-free Unsplash
   photo (Unsplash License: free for commercial use). To replace,
   just change the URL (or drop a local file in /assets and import).
   ────────────────────────────────────────────────────────── */

const U = (id, w = 800) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;

/* Unsplash serves any width from the same photo id, so a remote image can have
   a proper srcset just like the local ones. Without it the browser has a single
   candidate and downloads it whatever the viewport: an 800px file for a 369px
   box on a 1x desktop screen. Widths match the local sets so the breakpoints
   behave consistently across the three cards. */
const U_SET = (id, widths = [480, 720, 960]) =>
  widths.map((w) => `${U(id, w)} ${w}w`).join(", ");

/* The 8 launched services (matches services_manifest categories). */
export const SERVICES = [
  { id: "handyman",      name: "Handyman",      icon: "bi-tools",             desc: "Repairs, mounting, assembly & odd jobs.",       img: U("1731168273756-e02cae42265b"), accent: "var(--brand)" },
  { id: "painting",      name: "Painting",      icon: "bi-brush-fill",        desc: "Interior & exterior painting, done clean.",      img: U("1554995207-c18c203602cb"),    accent: "var(--legacy-0ea5e9)" },
  { id: "cleaning",      name: "Cleaning",      icon: "bi-house-heart-fill",  desc: "Home & office cleaning you can rely on.",         img: U("1563453392212-326f5e854473"),  accent: "var(--info)" },
  { id: "car-detailing", name: "Car Detailing", icon: "bi-car-front-fill",    desc: "Wash, polish & interior detailing.",              img: U("1520340356584-f9917d1eea6f"),  accent: "var(--warning)" },
  { id: "pet-care",      name: "Pet Care",      icon: "bi-heart-fill",        desc: "Grooming, sitting & walking for your pets.",      img: U("1548199973-03cce0bbc87b"),     accent: "var(--legacy-ec4899)" },
  { id: "cpa-services",  name: "CPA Services",  icon: "bi-calculator-fill",   desc: "Accounting, tax planning & filing.",              img: U("1664382951020-41874ae61a44"),  accent: "var(--brand-light)" },
  { id: "tutor",         name: "Tutor",         icon: "bi-book-half",         desc: "Academic & personal tutoring, any subject.",      img: U("1522881193457-37ae97c905bf"),  accent: "var(--accent-violet)" },
  { id: "fitness-coach", name: "Fitness Coach", icon: "bi-heart-pulse-fill",  desc: "Personal training & coaching that fits you.",     img: U("1571019614242-c5c5dee9f50b"),  accent: "var(--error)" },
];

/* How it works — 3 steps, each with a real photo */
export const HOW_STEPS = [
  {
    n: "01",
    title: "Tell us what you need",
    desc: "Pick a service, describe what you need, choose your preferred date and time. Done in under a minute.",
    img: U("1512428559087-560fa5ceab42", 960),
    srcSet: U_SET("1512428559087-560fa5ceab42"),
    width: 960,
    height: 640,
  },
  {
    n: "02",
    title: "Get matched with a local pro",
    desc: "Up to 3 local pros respond. Chat or call, review estimates, and confirm your booking inside the app.",
    /* Was /call.jpg — a 2.19 MB PNG behind a .jpg extension, rendered into a
       ~384px card. The sized WebP set below is 58 KB at its largest. */
    img: "/call-960.jpg",
    srcSet: "/call-480.webp 480w, /call-720.webp 720w, /call-960.webp 960w",
    width: 960,
    height: 640,
  },
  {
    n: "03",
    title: "Job done, you rate it",
    desc: "Your pro completes the work, the remaining balance is settled securely in-app, and you rate and review your pro.",
    /* Was "/step%203.jpg" — 2.27 MB, and a filename with a space in it. */
    img: "/step3-960.jpg",
    srcSet: "/step3-480.webp 480w, /step3-720.webp 720w, /step3-960.webp 960w",
    width: 960,
    height: 640,
  },
];

/* Reviews — real customer faces */
export const REVIEWS = [
  { name: "Sarah M.",  location: "Mississauga, ON", service: "House Cleaning",   rating: 5, img: U("1573496359142-b8d87734a5a2", 200), text: "Booked a deep clean and someone was at my door the next morning. Friendly, thorough, and the price matched the estimate exactly." },
  { name: "David R.",  location: "Toronto, ON", service: "Handyman",         rating: 5, img: U("1560250097-0b93528c311a", 200),  text: "Chatted with a pro in the app, got a quote in minutes, and it was fixed the same day. Prolper is my go-to now." },
  { name: "Amina K.",  location: "Brampton, ON", service: "Painting",         rating: 5, img: U("1573497019940-1c28c88b4f3e", 200), text: "Loved seeing ratings before choosing. The painter was exactly as advertised, clean, punctual and professional." },
  { name: "Marcus T.", location: "Oakville, ON", service: "Handyman",         rating: 5, img: U("1500648767791-00dcc994a43e", 200), text: "Paying through the app made everything feel safe. Estimate up front, work done, balance settled. Simple." },
  { name: "Priya S.",  location: "Markham, ON", service: "Pet Care",         rating: 4, img: U("1627161683077-e34782c24d81", 200), text: "My dog was groomed at home while I worked. Great communication throughout. Would absolutely use again." },
  { name: "Jason L.",  location: "Whitby, ON", service: "Car Detailing",    rating: 5, img: U("1519085360753-af0119f7cbe7", 200), text: "A local pro, fair fixed price, zero stress. Being able to rate afterward makes the whole thing feel trustworthy." },
];

