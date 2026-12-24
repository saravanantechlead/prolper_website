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

/* The launched services (matches services_manifest categories).
   Narrowed to Cleaning only, December 2026: the business relaunches as a
   cleaning-only marketplace, and a site advertising eight trades it cannot
   fulfil is worse than a small one it can. The other eight entries were
   deleted rather than commented out -- SERVICE_CONTENT, ALL_SERVICE_IDS and
   relatedServices() all derive from this list, so one line here is the whole
   switch. See SITE-CHANGES.md. */
export const SERVICES = [
  { id: "cleaning",      name: "Cleaning",      icon: "bi-house-heart-fill",  desc: "Home & office cleaning you can rely on.",         img: "/svc-cleaning.webp", w: 800, h: 533,      accent: "var(--info)" },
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

/* Reviews — real customer faces.
   Narrowed with SERVICES in December 2026. The three reviews whose quoted
   text named another trade (a painter, a dog groom, a same-day repair) were
   REMOVED rather than reworded: retargeting a sentence attributed to a named
   customer invents a testimonial that person never gave. The two kept here
   describe the platform, not a trade, so only their service label changed.
   Replace these with real cleaning reviews before the relaunch. */
export const REVIEWS = [
  { name: "Sarah M.",  location: "City Centre, Mississauga", service: "House Cleaning",   rating: 5, img: "/review-01.webp", w: 200, h: 300, text: "Booked a deep clean and someone was at my door the next morning. Friendly, thorough, and the price matched the estimate exactly." },
  { name: "Marcus T.", location: "Erin Mills, Mississauga", service: "Cleaning",         rating: 5, img: "/review-04.webp", w: 200, h: 300, text: "Paying through the app made everything feel safe. Estimate up front, work done, balance settled. Simple." },
  { name: "Jason L.",  location: "Lorne Park, Mississauga", service: "Cleaning",         rating: 5, img: "/review-06.webp", w: 200, h: 300, text: "A local pro, fair fixed price, zero stress. Being able to rate afterward makes the whole thing feel trustworthy." },
];

