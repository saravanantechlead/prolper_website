import React from "react";
import "./TestimonialsSection.css";

/* NOTE: this component is currently unused — the home page renders reviews from
   StandardSection (src/data/siteContent.js REVIEWS) instead. Kept in sync with
   the real service list and service area anyway, so it can't reintroduce
   reviews for services we don't sell if it is ever wired back up.

   Narrowed with SERVICES in December 2026. Four of the six were REMOVED, not
   reworded: their quoted text named a trade (flat-pack wardrobes, a painter,
   a dog groom, a vetted detailer), and retargeting a sentence attributed to
   a named customer invents a testimonial that person never gave. The two
   left describe the platform, so only a service label changed. Two is thin —
   replace with real cleaning reviews before this is wired up. */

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
    name: "Marcus T.",
    location: "Erin Mills, Mississauga",
    service: "Cleaning",
    rating: 5,
    text: "Paying through the app made everything feel safe. Estimate up front, work done, balance settled. Simple. I've already recommended it to my whole street.",
    initial: "M",
    accent: "var(--warning)",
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
