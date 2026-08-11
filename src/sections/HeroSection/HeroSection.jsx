import React from "react";
import { useNavigate } from "react-router-dom";
import ServiceSearch from "../../components/ServiceSearch/ServiceSearch";
import "./HeroSection.css";

const HeroSection = () => {
  const navigate = useNavigate();

  return (
    <section className="nh-hero" id="top">
      {/* Full-bleed background photo + readability scrim */}
      <div className="nh-hero-bg" aria-hidden="true" />
      <div className="nh-hero-scrim" aria-hidden="true" />

      <div className="nh-hero-inner">
        <h1 className="nh-hero-title">
          Find your <span className="nh-teal">Pro&nbsp;Helper</span>, booked when you need it.
        </h1>

        <ServiceSearch showChips={false} />

        <p className="nh-hero-help">
          Need help finding the right service? <a href="/#contact-section">Chat with us</a>
        </p>

        <button className="nh-hero-viewall" onClick={() => navigate("/services")}>
          View all services
        </button>
      </div>
    </section>
  );
};

export default HeroSection;
