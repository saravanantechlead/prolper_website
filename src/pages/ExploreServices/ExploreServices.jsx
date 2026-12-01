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

      {/* All services */}
      <section className="ex-grid-sec">
        <div className="ex-grid">
          {SERVICES.map((s) => {
            /* A disabled service keeps its card and its page — only the
               promise changes. Sending someone to "Book now" for work no pro
               can accept is the thing worth avoiding, not the listing. */
            const bookable = isEnabled(s.id);
            return (
              <button
                key={s.id}
                className={`ex-card${bookable ? "" : " ex-card-soon"}`}
                style={{ "--accent": s.accent }}
                onClick={() => {
                  trackCategoryOpened(s.id, "explore_services");
                  navigate(`/service/${s.id}`);
                }}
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
      </section>

      <FooterSection />
    </div>
  );
};

export default ExploreServices;
