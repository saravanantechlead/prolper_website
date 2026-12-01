import React from "react";
import { useNavigate } from "react-router-dom";
import { SERVICES } from "../../data/siteContent";
import { SERVICE_AREA_LABEL } from "../../data/cities";
import ServiceSearch from "../../components/ServiceSearch/ServiceSearch";
import Seo from "../../components/Seo/Seo";
import FooterSection from "../../sections/FooterSection/FooterSection";
import "./ExploreServices.css";
import { trackCategoryOpened } from "../../analytics";
import { useServiceStatus } from "../../hooks/useServiceManifest";

/* /services — browse-everything page: search on top, every service as a card. */
const ExploreServices = () => {
  const { isEnabled } = useServiceStatus();
  const navigate = useNavigate();

  const open = SERVICES.filter((s) => isEnabled(s.id));
  const soon = SERVICES.filter((s) => !isEnabled(s.id));

  /* Degenerate case: if the manifest enables none of the services we publish,
     show them all in the grid rather than rendering an empty page. The baked
     list makes this near-impossible, but an empty /services is bad enough to
     be worth two lines. In that case the cards keep their inline badge. */
  const gridServices = open.length ? open : SERVICES;
  const soonServices = open.length ? soon : [];

  const goTo = (s, from) => {
    trackCategoryOpened(s.id, from);
    navigate(`/service/${s.id}`);
  };

  return (
    <div className="ex-page">
      <Seo
        title="Explore Services in Mississauga | Prolper"
        description="Every Prolper service in Mississauga: handyman, cleaning, painting, car detailing, pet care, CPA, tutoring and fitness."
        path="/services"
      />

      {/* Search hero */}
      <section className="ex-hero">
        <div className="ex-hero-inner">
          <h1 className="ex-title">Prolper keeps your life running, at home and beyond.</h1>
          <p className="ex-sub">Search what you need, or browse everything we offer across {SERVICE_AREA_LABEL}.</p>
          <ServiceSearch showChips={true} />
        </div>
      </section>

      {/* Bookable services. The grid is the page's promise, so only work a pro
          can actually accept belongs in it. */}
      <section className="ex-grid-sec">
        <div className="ex-grid">
          {gridServices.map((s) => {
            const bookable = isEnabled(s.id);
            return (
              <button
                key={s.id}
                className={`ex-card${bookable ? "" : " ex-card-soon"}`}
                style={{ "--accent": s.accent }}
                onClick={() => goTo(s, "explore_services")}
                aria-label={bookable ? `Book ${s.name}` : `${s.name} — coming soon`}
              >
                <span className="ex-card-img">
                  <img src={s.img} alt={s.name} width={s.w} height={s.h} loading="lazy" />
                </span>
                <span className="ex-card-body">
                  <span className="ex-card-name">
                    {s.name}
                    {!bookable && <span className="ex-card-badge">Coming soon</span>}
                  </span>
                  <span className="ex-card-desc">{s.desc}</span>
                  <span className="ex-card-cta">
                    {bookable
                      ? <>Book now <i className="bi bi-arrow-right"></i></>
                      : <>Read more <i className="bi bi-arrow-right"></i></>}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Coming soon, kept out of the grid but still reachable. The point is
            to stop unbookable work competing for attention with work a pro can
            accept, not to hide it — these pages stay indexed and still carry
            their copy and FAQs.

            Note this panel is navigation for people, not for crawlers: like the
            grid above it, each entry is a button, so /services contributes no
            crawlable href to a service page. Their internal links come from
            /locations, the area pages and the sibling cross-links on each
            service page. */}
        {soonServices.length > 0 && (
          <aside className="ex-soon" aria-labelledby="ex-soon-h">
            <div className="ex-soon-head">
              <span className="ex-soon-tag">
                <i className="bi bi-hourglass-split"></i> Coming soon
              </span>
              <h2 className="ex-soon-h" id="ex-soon-h">
                Not booking yet in {SERVICE_AREA_LABEL}
              </h2>
              <p className="ex-soon-lead">
                We&rsquo;re onboarding pros for these. Read what each one will cover,
                and we&rsquo;ll open bookings as they join.
              </p>
            </div>
            <ul className="ex-soon-list">
              {soonServices.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    className="ex-soon-chip"
                    style={{ "--accent": s.accent }}
                    onClick={() => goTo(s, "explore_services_soon")}
                    aria-label={`${s.name} — coming soon`}
                  >
                    <span className="ex-soon-dot" aria-hidden="true"></span>
                    {s.name}
                    <i className="bi bi-arrow-right" aria-hidden="true"></i>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </section>

      <FooterSection />
    </div>
  );
};

export default ExploreServices;
