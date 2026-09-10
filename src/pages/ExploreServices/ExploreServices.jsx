import React from "react";
import { useNavigate } from "react-router-dom";
import { SERVICES } from "../../data/siteContent";
import { SERVICE_AREA_LABEL } from "../../data/cities";
import ServiceSearch from "../../components/ServiceSearch/ServiceSearch";
import Seo from "../../components/Seo/Seo";
import FooterSection from "../../sections/FooterSection/FooterSection";
import "./ExploreServices.css";
import { trackCategoryOpened } from "../../analytics";

/* /services — browse-everything page: search on top, every service as a card. */
const ExploreServices = () => {
  const navigate = useNavigate();

  return (
    <div className="ex-page">
      <Seo
        title="Explore Services Across the GTA & SW Ontario | Prolper"
        description="Browse every service Prolper offers across the GTA and Southwestern Ontario — handyman, cleaning, painting, car detailing, pet care, CPA, tutoring and fitness. Search what you need and book a local pro in minutes."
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
          {SERVICES.map((s) => (
            <button
              key={s.id}
              className="ex-card"
              style={{ "--accent": s.accent }}
              onClick={() => {
                trackCategoryOpened(s.id, "explore_services");
                navigate(`/service/${s.id}`);
              }}
              aria-label={`Book ${s.name}`}
            >
              <span className="ex-card-img">
                <img src={s.img} alt={s.name} loading="lazy" />
              </span>
              <span className="ex-card-body">
                <span className="ex-card-name">{s.name}</span>
                <span className="ex-card-desc">{s.desc}</span>
                <span className="ex-card-cta">Book now <i className="bi bi-arrow-right"></i></span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <FooterSection />
    </div>
  );
};

export default ExploreServices;
