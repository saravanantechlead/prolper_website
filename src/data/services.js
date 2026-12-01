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
const RICH = {
  handyman: {
    category: "Home services",
    intro:
      "Book a local handyman in Mississauga for repairs, furniture assembly, TV mounting and all the odd jobs on your list. Get matched with a rated pro in minutes and pay securely in the app.",
    /* Snippet-length copy for <meta name="description">; `intro` above is
       on-page body text and runs past what Google will show. */
    metaDescription:
      "Book a local handyman in Mississauga for repairs, assembly, TV mounting and odd jobs. Upfront estimates, pay in-app.",
    included: [
      "Furniture & IKEA assembly",
      "TV, shelf & mirror mounting",
      "Drywall patching & minor repairs",
      "Door, lock & hardware fixes",
      "Picture hanging & odd jobs",
      "Fixture & small appliance installs",
    ],
    faqs: [
      { q: "How much does a handyman cost in Mississauga?", a: "It depends on the job. Your matched pro sends an upfront estimate before you confirm, so there are no surprises — you only pay once you agree the price." },
      { q: "How quickly can I book a handyman?", a: "Most customers get matched with a local handyman within minutes and can book same-day or next-day, depending on availability." },
      { q: "Are the handymen local to my city?", a: "Yes. Prolper matches you with independent pros who already work your part of Mississauga — Port Credit, Streetsville, Erin Mills, City Centre, Meadowvale and Lorne Park. Enter your address and we'll match you with pros who cover it." },
      { q: "How do I pay?", a: "Payment is handled securely inside the Prolper app once the job is agreed — no cash and no chasing invoices." },
      { q: "Is there a handyman near me?", a: "We serve Mississauga, including Port Credit, Streetsville, Erin Mills, City Centre, Meadowvale and Lorne Park. Enter your address when you book and we'll confirm your area instantly." },
      { q: "Can I book a handyman for one small job?", a: "Yes. There's no minimum job size — mounting a single shelf or a one-hour list of odd jobs is a perfectly normal booking. Describe what you need and your pro will estimate it upfront." },
    ],
  },
  painting: {
    category: "Home services",
    intro:
      "Find a local painter in Mississauga for interior and exterior painting done clean. Get matched with a rated pro, see a clear estimate, and book in minutes.",
    /* Snippet-length copy for <meta name="description">; `intro` above is
       on-page body text and runs past what Google will show. */
    metaDescription:
      "Find a local painter in Mississauga for interior and exterior work done clean. Rated pros, clear estimates, pay in-app.",
    included: [
      "Interior wall & ceiling painting",
      "Exterior & trim painting",
      "Accent walls & feature colours",
      "Prep, priming & patching",
      "Doors, cabinets & trim",
      "Colour advice from your pro",
    ],
    faqs: [
      { q: "How much does painting a room cost?", a: "Pricing varies with room size, prep and paint. Your painter gives an upfront estimate in the app before you confirm." },
      { q: "Do painters bring their own supplies?", a: "Most pros bring their tools and can supply or advise on paint. Confirm the details in-chat with your matched painter." },
      { q: "Can I book interior and exterior painting?", a: "Yes — describe the job when you book and you'll be matched with a local painter who covers it." },
      { q: "Is the work rated?", a: "Every painter on Prolper is rated by past customers, so you can choose with confidence." },
      { q: "Is there a painter near me?", a: "We serve Mississauga, including Port Credit, Streetsville, Erin Mills, City Centre, Meadowvale and Lorne Park. Enter your address when you book and we'll confirm your area instantly." },
      { q: "How soon can a painter start?", a: "Most customers are matched within minutes and can book a start date from today up to 30 days ahead. Bigger exterior jobs usually need a visit or photos first, which you can arrange in-chat." },
    ],
  },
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
  "pest-control": {
    category: "Home services",
    intro:
      "Book pest control in Mississauga for ants, cockroaches, mice, wasps and more. Match with a licensed local technician, get an upfront estimate, and pay securely in the app.",
    /* Snippet-length copy for <meta name="description">; `intro` above is
       on-page body text and runs past what Google will show. */
    metaDescription:
      "Book pest control in Mississauga — ants, roaches, mice, wasps and bed bugs. Licensed locals, upfront pricing, pay in-app.",
    included: [
      "Ant, cockroach & spider treatment",
      "Mice & rodent control",
      "Wasp & hornet nest removal",
      "Bed bug inspection & treatment",
      "Exterior perimeter spraying",
      "Follow-up visits where needed",
    ],
    faqs: [
      { q: "How much does pest control cost in Mississauga?", a: "It depends on the pest, the size of the property and whether follow-up visits are needed. You'll see an upfront estimate before you book." },
      { q: "Are the technicians licensed?", a: "Pest treatment in Ontario is licensed work, and we ask providers to hold the appropriate licence. You can see a technician's profile and rating before you accept." },
      { q: "Is the treatment safe for children and pets?", a: "Your technician will tell you which products they plan to use and how long to stay out of the treated area. Mention children or pets in the chat when you book so they can plan around it." },
      { q: "How soon can someone come out?", a: "It depends on technician availability. Wasp nests and rodents are usually treated as urgent — say so when you book and we'll match you with whoever can come soonest." },
      { q: "Will one visit be enough?", a: "Often yes for wasps or a single ant trail. Infestations like bed bugs or mice usually need a follow-up, which your technician will agree with you upfront rather than after." },
      { q: "Is payment secure?", a: "Yes, you pay securely in the Prolper app once the work is agreed. No cash needed." },
    ],
  },
  "car-detailing": {
    category: "Auto services",
    intro:
      "Book mobile car detailing in Mississauga — wash, polish and interior detailing that comes to you. Match with a rated local detailer and pay securely in the app.",
    /* Snippet-length copy for <meta name="description">; `intro` above is
       on-page body text and runs past what Google will show. */
    metaDescription:
      "Mobile car detailing in Mississauga: wash, polish and interior detailing that comes to you. Rated pros, pay in-app.",
    included: [
      "Exterior hand wash & wax",
      "Paint polish & decontamination",
      "Interior vacuum & shampoo",
      "Leather & upholstery care",
      "Headlight restoration",
      "Mobile service at your location",
    ],
    faqs: [
      { q: "Do you offer mobile car detailing?", a: "Many Prolper detailers come to your home or workplace anywhere we operate. Confirm mobile service with your matched pro when you book." },
      { q: "How long does a full detail take?", a: "A full interior and exterior detail typically takes a few hours. Your detailer confirms timing with the estimate." },
      { q: "How much does car detailing cost?", a: "It depends on vehicle size and the package. You'll get an upfront quote in the app before you confirm." },
      { q: "Can I book interior-only detailing?", a: "Yes — just describe what you need and you'll be matched with a detailer who offers it." },
      { q: "Is there a car detailer near me?", a: "We serve Mississauga, including Port Credit, Streetsville, Erin Mills, City Centre, Meadowvale and Lorne Park. Enter your address when you book and we'll confirm your area instantly." },
      { q: "How soon can I book a detailer?", a: "You can request a slot from today up to 30 days ahead, in a morning or afternoon window. Mobile detailers fit around your driveway or workplace parking, so confirm access when you book." },
    ],
  },
  "pet-care": {
    category: "Pet services",
    intro:
      "Find local pet care in Mississauga — grooming, sitting and dog walking from rated pet lovers. Match in minutes and book with secure in-app payment.",
    /* Snippet-length copy for <meta name="description">; `intro` above is
       on-page body text and runs past what Google will show. */
    metaDescription:
      "Local pet care in Mississauga — grooming, sitting and dog walking from rated pet lovers. Matched in minutes, pay in-app.",
    included: [
      "Dog walking & drop-in visits",
      "Pet sitting & boarding",
      "At-home grooming & bathing",
      "Nail trims & tidy-ups",
      "Feeding & medication visits",
      "Puppy & senior pet care",
    ],
    faqs: [
      { q: "Can I book at-home dog grooming?", a: "Yes — many Prolper pros offer mobile grooming in Mississauga so your pet stays comfortable at home." },
      { q: "How do I choose a pet sitter?", a: "You'll be matched with local pet-care pros and can chat, review ratings, and pick the right fit before booking." },
      { q: "Is dog walking available on a schedule?", a: "Yes, you can book one-off walks or set up a recurring routine with your walker." },
      { q: "Are pet-care pros rated?", a: "Every pro is rated by past customers, so you can book pet care with confidence." },
      { q: "Is there a dog groomer or pet sitter near me?", a: "We serve Mississauga, including Port Credit, Streetsville, Erin Mills, City Centre, Meadowvale and Lorne Park. Enter your address when you book and we'll confirm your area instantly." },
      { q: "How much does dog grooming cost?", a: "It depends on your dog's size, coat and the groom you want. Your matched groomer sends an upfront estimate before you confirm, so you agree the price first." },
    ],
  },
  "cpa-services": {
    category: "Professional services",
    intro:
      "Connect with a local CPA in Mississauga for accounting, tax planning and filing. Match with a rated professional and handle it all through the Prolper app.",
    /* Snippet-length copy for <meta name="description">; `intro` above is
       on-page body text and runs past what Google will show. */
    metaDescription:
      "Find a local CPA in Mississauga for accounting, tax planning and filing. Rated professionals, handled in the Prolper app.",
    included: [
      "Personal & business tax filing",
      "Bookkeeping & accounting",
      "Tax planning & advice",
      "Small business & self-employed",
      "GST/HST filing",
      "Year-end financial statements",
    ],
    faqs: [
      { q: "Can a CPA help with personal tax returns?", a: "Yes. Prolper matches you with local accountants who handle personal, self-employed and small-business tax filing." },
      { q: "Do you offer year-round accounting?", a: "Many pros offer ongoing bookkeeping and tax planning, not just tax season. Discuss your needs in-chat." },
      { q: "How much do CPA services cost?", a: "Fees vary with the work involved. You'll get a clear estimate from your matched accountant before you commit." },
      { q: "Is my financial information private?", a: "Your details stay private, and communication and payment run securely through the Prolper app." },
      { q: "Is there a CPA near me?", a: "We serve Mississauga, including Port Credit, Streetsville, Erin Mills, City Centre, Meadowvale and Lorne Park. Enter your address when you book and we'll confirm your area instantly." },
      { q: "When should I book a CPA for tax season?", a: "Earlier is easier — CPAs get busy through February and March, so booking ahead gives you more choice of pro and appointment time. Year-round bookkeeping and planning can start any time." },
    ],
  },
  tutor: {
    category: "Learning services",
    intro:
      "Find a local tutor in Mississauga for academic and personal tutoring in any subject. Match with a rated tutor for in-person or online lessons and book in minutes.",
    /* Snippet-length copy for <meta name="description">; `intro` above is
       on-page body text and runs past what Google will show. */
    metaDescription:
      "Find a local tutor in Mississauga for any subject, in person or online. Rated tutors, upfront rates, booked in minutes.",
    included: [
      "Math, science & English",
      "Elementary to high school",
      "Exam & test prep",
      "Homework help & study skills",
      "Languages & music",
      "In-person or online lessons",
    ],
    faqs: [
      { q: "What subjects can I get tutoring for?", a: "Prolper tutors cover a wide range — math, sciences, English, languages, music and more, from elementary through high school and beyond." },
      { q: "Are lessons in person or online?", a: "Both. Many tutors offer in-person sessions in your city as well as online lessons — pick what suits you." },
      { q: "How much does a tutor cost?", a: "Rates vary by subject and level. Your tutor shares their rate up front so you can decide before booking." },
      { q: "Can I book regular sessions?", a: "Yes — arrange one-off help or a recurring weekly schedule with your tutor." },
      { q: "Is there a tutor near me?", a: "We serve Mississauga, including Port Credit, Streetsville, Erin Mills, City Centre, Meadowvale and Lorne Park. Enter your address when you book and we'll confirm your area instantly." },
      { q: "Do you offer tutoring for high school and university?", a: "Yes — tutors on Prolper cover elementary through high school, and many take college and university subjects too. Say the subject and level when you book so you're matched with the right person." },
    ],
  },
  "fitness-coach": {
    category: "Health & fitness",
    intro:
      "Book a personal trainer or fitness coach in Mississauga. Match with a rated coach for training and coaching that fits your goals — at home, in the gym or online.",
    /* Snippet-length copy for <meta name="description">; `intro` above is
       on-page body text and runs past what Google will show. */
    metaDescription:
      "Book a personal trainer in Mississauga — at home, in the gym or online. Rated coaches, upfront rates, booked in minutes.",
    included: [
      "1-on-1 personal training",
      "Custom workout programs",
      "Weight loss & strength coaching",
      "At-home, gym or online sessions",
      "Nutrition & habit guidance",
      "Beginner to advanced levels",
    ],
    faqs: [
      { q: "Do personal trainers come to my home?", a: "Many Prolper coaches offer at-home and outdoor sessions in Mississauga, plus gym and online options. Confirm when you book." },
      { q: "Can a coach help with weight loss?", a: "Yes — trainers build programs around your goals, whether that's weight loss, strength, or general fitness." },
      { q: "How much does a personal trainer cost?", a: "Rates depend on the coach and session type. You'll see the rate up front before you confirm." },
      { q: "I'm a beginner — is that okay?", a: "Absolutely. Coaches work with all levels and tailor sessions to where you're starting from." },
      { q: "Is there a personal trainer near me?", a: "We serve Mississauga, including Port Credit, Streetsville, Erin Mills, City Centre, Meadowvale and Lorne Park. Enter your address when you book and we'll confirm your area instantly." },
      { q: "How soon can I start with a trainer?", a: "Most customers are matched within minutes and can book a first session from today up to 30 days ahead. Many coaches offer at-home, outdoor, gym or online sessions — pick what suits you." },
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
