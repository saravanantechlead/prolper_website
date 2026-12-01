/* ──────────────────────────────────────────────────────────
   CENTRALIZED SITE CONTENT — swap these for your own Prolper
   photos anytime.

   Every image below is served from our own origin. They began as
   royalty-free Unsplash photos (Unsplash License: free for commercial
   use) and were pulled in at the exact widths they render at. Hotlinking
   them cost a third-party origin on the render path, and images that
   could not carry the one-year immutable cache header in firebase.json.

   To replace one, drop the new file in /public and change the path.
   Filenames are unhashed and served immutable, so a changed image needs
   a changed filename — same rule as the call-* and step* sets.
   ────────────────────────────────────────────────────────── */

/* The 8 launched services (matches services_manifest categories). */
export const SERVICES = [
  { id: "handyman",      name: "Handyman",      icon: "bi-tools",             desc: "Repairs, mounting, assembly & odd jobs.",       img: "/svc-handyman.webp", w: 800, h: 1200,      accent: "var(--brand)" },
  { id: "painting",      name: "Painting",      icon: "bi-brush-fill",        desc: "Interior & exterior painting, done clean.",      img: "/svc-painting.webp", w: 800, h: 533,      accent: "var(--legacy-0ea5e9)" },
  { id: "cleaning",      name: "Cleaning",      icon: "bi-house-heart-fill",  desc: "Home & office cleaning you can rely on.",         img: "/svc-cleaning.webp", w: 800, h: 533,      accent: "var(--info)" },
  { id: "pest-control",  name: "Pest Control",  icon: "bi-shield-fill-check", desc: "Ants, roaches, rodents & wasps, handled.",        img: "/svc-pest-control.webp", w: 800, h: 533,  accent: "var(--brand-strong)" },
  { id: "car-detailing", name: "Car Detailing", icon: "bi-car-front-fill",    desc: "Wash, polish & interior detailing.",              img: "/svc-car-detailing.webp", w: 800, h: 450, accent: "var(--warning)" },
  { id: "pet-care",      name: "Pet Care",      icon: "bi-heart-fill",        desc: "Grooming, sitting & walking for your pets.",      img: "/svc-pet-care.webp", w: 800, h: 534,      accent: "var(--legacy-ec4899)" },
  { id: "cpa-services",  name: "CPA Services",  icon: "bi-calculator-fill",   desc: "Accounting, tax planning & filing.",              img: "/svc-cpa-services.webp", w: 800, h: 532,  accent: "var(--brand-light)" },
  { id: "tutor",         name: "Tutor",         icon: "bi-book-half",         desc: "Academic & personal tutoring, any subject.",      img: "/svc-tutor.webp", w: 800, h: 533,         accent: "var(--accent-violet)" },
  { id: "fitness-coach", name: "Fitness Coach", icon: "bi-heart-pulse-fill",  desc: "Personal training & coaching that fits you.",     img: "/svc-fitness-coach.webp", w: 800, h: 533, accent: "var(--error)" },
];

/* How it works — 3 steps, each with a real photo */
export const HOW_STEPS = [
  {
    n: "01",
    title: "Tell us what you need",
    desc: "Pick a service, describe what you need, choose your preferred date and time. Done in under a minute.",
    img: "/step1-960.jpg",
    srcSet: "/step1-480.webp 480w, /step1-720.webp 720w, /step1-960.webp 960w",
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
  { name: "Sarah M.",  location: "City Centre, Mississauga", service: "House Cleaning",   rating: 5, img: "/review-01.webp", w: 200, h: 300, text: "Booked a deep clean and someone was at my door the next morning. Friendly, thorough, and the price matched the estimate exactly." },
  { name: "David R.",  location: "Port Credit, Mississauga", service: "Handyman",         rating: 5, img: "/review-02.webp", w: 200, h: 300,  text: "Chatted with a pro in the app, got a quote in minutes, and it was fixed the same day. Prolper is my go-to now." },
  { name: "Amina K.",  location: "Streetsville, Mississauga", service: "Painting",         rating: 5, img: "/review-03.webp", w: 200, h: 300, text: "Loved seeing ratings before choosing. The painter was exactly as advertised, clean, punctual and professional." },
  { name: "Marcus T.", location: "Erin Mills, Mississauga", service: "Handyman",         rating: 5, img: "/review-04.webp", w: 200, h: 300, text: "Paying through the app made everything feel safe. Estimate up front, work done, balance settled. Simple." },
  { name: "Priya S.",  location: "Meadowvale, Mississauga", service: "Pet Care",         rating: 4, img: "/review-05.webp", w: 200, h: 288, text: "My dog was groomed at home while I worked. Great communication throughout. Would absolutely use again." },
  { name: "Jason L.",  location: "Lorne Park, Mississauga", service: "Car Detailing",    rating: 5, img: "/review-06.webp", w: 200, h: 300, text: "A local pro, fair fixed price, zero stress. Being able to rate afterward makes the whole thing feel trustworthy." },
];

