import React from "react";
import "./TestimonialsSection.css";

/* NOTE: this component is currently unused — the home page renders reviews from
   StandardSection (src/data/siteContent.js REVIEWS) instead. Kept in sync with
   the real service list and service area anyway, so it can't reintroduce
   reviews for services we don't sell if it is ever wired back up. */

const REVIEWS = [
  {
    name: "Sarah M.",
    location: "Port Credit, Mississauga",
    service: "House Cleaning",
    rating: 5,
    text: "Booked a deep clean on a Sunday and someone was at my door the next morning. The pro was friendly, thorough and the price matched the estimate exactly. No surprises.",
    initial: "S",
    accent: "var(--brand)",
  },
  {
    name: "David R.",
    location: "Port Credit, Mississauga",
    service: "Handyman",
    rating: 5,
    text: "Two flat-pack wardrobes I'd been avoiding for months. I chatted with a pro in the app, got a quote in minutes, and both were built the same day. Prolper is now my go-to.",
    initial: "D",
    accent: "var(--info)",
  },
  {
    name: "Amina K.",
    location: "Streetsville, Mississauga",
    service: "Painting",
    rating: 5,
    text: "Loved being able to see reviews and ratings before choosing. The painter I picked was exactly as advertised — clean, punctual and professional.",
    initial: "A",
    accent: "var(--legacy-ec4899)",
  },
  {
    name: "Marcus T.",
    location: "Erin Mills, Mississauga",
    service: "Handyman",
    rating: 5,
    text: "Paying through the app made everything feel safe. Estimate up front, work done, balance settled. Simple. I've already recommended it to my whole street.",
    initial: "M",
    accent: "var(--warning)",
  },
  {
    name: "Priya S.",
    location: "Clarkson, Mississauga",
    service: "Pet Care",
    rating: 4,
    text: "My dog was groomed at home while I worked, and I had photos before I'd even finished lunch. Great communication throughout via chat and call. Would use again.",
    initial: "P",
    accent: "var(--legacy-0ea5e9)",
  },
  {
    name: "Jason L.",
    location: "Lorne Park, Mississauga",
    service: "Car Detailing",
    rating: 5,
    text: "A vetted local detailer, fair fixed price, zero stress. Being able to rate them afterward makes the whole marketplace feel trustworthy.",
    initial: "J",
    accent: "var(--accent-violet)",
  },
];

const Stars = ({ n }) => (
  <span className="nh-rev-stars" aria-label={`${n} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((s) => (
      <i key={s} className={`bi ${s <= n ? "bi-star-fill" : "bi-star"}`}></i>
    ))}
  </span>
);

const TestimonialsSection = () => {
  // Duplicate the list so the marquee loops seamlessly.
  const loop = [...REVIEWS, ...REVIEWS];

  return (
    <section className="nh-reviews" id="reviews">
      <div className="nh-section-inner">
        <div className="nh-reviews-header nh-animate">
          <span className="nh-reviews-eyebrow">Loved by locals</span>
          <h2 className="nh-reviews-title">Real jobs. Real reviews.</h2>
          <p className="nh-reviews-lead">
            Every pro on Prolper is rated by the people they've helped — so you always
            know who you're hiring.
          </p>
        </div>
      </div>

      <div className="nh-reviews-marquee nh-animate nh-d2">
        <div className="nh-reviews-track">
          {loop.map((r, i) => (
            <article className="nh-rev-card" key={i} style={{ "--rev-accent": r.accent }}>
              <div className="nh-rev-top">
                <Stars n={r.rating} />
                <span className="nh-rev-verified">
                  <i className="bi bi-patch-check-fill"></i> Local pro
                </span>
              </div>
              <p className="nh-rev-text">“{r.text}”</p>
              <div className="nh-rev-foot">
                <span className="nh-rev-avatar">{r.initial}</span>
                <div className="nh-rev-meta">
                  <span className="nh-rev-name">{r.name}</span>
                  <span className="nh-rev-sub">{r.service} · {r.location}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;
