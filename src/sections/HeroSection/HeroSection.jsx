import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import ServiceSearch from "../../components/ServiceSearch/ServiceSearch";
import "./HeroSection.css";

const HeroSection = () => {
  const navigate = useNavigate();
  // Cross-fade the hero photo in over the inline blur placeholder.
  const heroImgRef = useRef(null);
  const [heroLoaded, setHeroLoaded] = useState(false);

  // A preloaded or cached photo can finish decoding before React attaches the
  // onLoad handler, in which case that event never fires. Checking .complete
  // on mount keeps the image from being stuck at opacity 0 — the common case
  // on repeat visits, since the preload in index.html starts it early.
  useEffect(() => {
    if (heroImgRef.current?.complete) setHeroLoaded(true);
  }, []);

  return (
    <section className="nh-hero" id="top">
      {/* Full-bleed background photo + readability scrim */}
      <div className="nh-hero-bg" aria-hidden="true" />
      <picture className="nh-hero-picture">
        <source
          type="image/webp"
          sizes="100vw"
          srcSet="/proworker-640.webp 640w, /proworker-960.webp 960w, /proworker-1280.webp 1280w, /proworker-1536.webp 1536w"
        />
        <img
          ref={heroImgRef}
          className={`nh-hero-img${heroLoaded ? " is-loaded" : ""}`}
          src="/proworker-1536.jpg"
          alt=""
          aria-hidden="true"
          width="1536"
          height="1024"
          fetchPriority="high"
          decoding="async"
          onLoad={() => setHeroLoaded(true)}
          // If the photo 404s, drop it and leave the placeholder + scrim over
          // the section's teal gradient rather than showing a broken image.
          onError={(e) => { e.currentTarget.style.display = "none"; }}
        />
      </picture>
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
