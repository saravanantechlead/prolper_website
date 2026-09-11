import React from "react";
import { Link } from "react-router-dom";
import {
  CITIES,
  CITIES_BY_REGION,
  CITY_COUNT,
  SERVICE_AREA_LABEL,
  SERVICE_AREA_SHORT,
} from "../../data/cities";
import { NEIGHBORHOODS, NEIGHBORHOOD_SLUGS, LOCAL_SERVICE_IDS } from "../../data/neighborhoods";
import { SERVICE_CONTENT, ALL_SERVICE_IDS } from "../../data/services";
import { SERVICES as SERVICE_CARDS } from "../../data/siteContent";
import Seo from "../../components/Seo/Seo";
import FooterSection from "../../sections/FooterSection/FooterSection";
import "./Locations.css";

const SITE = "https://www.prolper.com";

/* /locations — the hub for the per-city pages.
 *
 * The 125 city and neighbourhood pages existed but were reachable only from the
 * sitemap and from each other, so crawl depth to any one of them ran through
 * whichever page happened to link it. This page links every one of them from a
 * single hop off the footer, and gives a visitor one place to answer "do you
 * cover where I live?" without guessing at a URL.
 *
 * Grouped by region rather than listed A-Z: 19 flat city names is a wall, and
 * the regions are how people here actually describe where they are.
 */
const SERVICES = LOCAL_SERVICE_IDS.map((id) => SERVICE_CONTENT[id]);

/* The other three. Only LOCAL_SERVICE_IDS get per-city pages — the rest are
   delivered online or anywhere in the service area, so a page per city would
   be 57 near-identical ones saying the same thing.
   Derived rather than listed, so moving a service into LOCAL_SERVICE_IDS
   removes it from this section automatically instead of showing it twice. */
const ANYWHERE_SERVICES = ALL_SERVICE_IDS
  .filter((id) => !LOCAL_SERVICE_IDS.includes(id))
  .map((id) => ({
    ...SERVICE_CONTENT[id],
    /* siteContent's one-line `desc`, not metaDescription: these sit next to
       the city blurbs, which are short phrases. A 140-char meta description
       here had to be line-clamped, which cut it mid-clause. */
    blurb: SERVICE_CARDS.find((c) => c.id === id)?.desc ?? "",
  }));

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      "@id": `${SITE}/locations`,
      name: "Prolper Service Areas",
      url: `${SITE}/locations`,
      about: { "@id": `${SITE}/#organization` },
      description: `The ${CITY_COUNT} cities Prolper serves across ${SERVICE_AREA_LABEL}.`,
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Service areas", item: `${SITE}/locations` },
      ],
    },
  ],
};

const Locations = () => (
  <div className="lo-page">
    <Seo
      title={`Service Areas — ${CITY_COUNT} Cities Across ${SERVICE_AREA_SHORT} | Prolper`}
      description={`Every city Prolper covers across ${SERVICE_AREA_LABEL} — handyman, cleaning, painting, car detailing and pet care, booked in minutes.`}
      path="/locations"
      jsonLd={JSON_LD}
    />

    <section className="lo-hero">
      <div className="lo-hero-inner">
        <h1 className="lo-title">Find a local pro where you live</h1>
        <p className="lo-sub">
          Prolper covers {CITY_COUNT} cities across {SERVICE_AREA_LABEL}. Pick your city for the
          services booked locally, and see below for the ones we cover everywhere we operate.
        </p>
      </div>
    </section>

    <section className="lo-body">
      {CITIES_BY_REGION.map(({ region, slugs }) => (
        <div className="lo-region" key={region}>
          <h2 className="lo-region-name">
            {region}
            <span className="lo-region-count">
              {slugs.length} {slugs.length === 1 ? "city" : "cities"}
            </span>
          </h2>
          <div className="lo-grid">
            {slugs.map((slug) => (
              <div className="lo-card" key={slug}>
                <h3 className="lo-city">{CITIES[slug].name}</h3>
                <p className="lo-blurb">{CITIES[slug].blurb}</p>
                <ul className="lo-links">
                  {SERVICES.map((s) => (
                    <li key={s.id}>
                      {/* The link text carries the city name as well as the
                          service: "Handyman" repeated 19 times tells a crawler
                          (and a screen reader running through the list) nothing
                          about where any of them go. */}
                      <Link to={`/service/${s.id}/${slug}`}>
                        {s.title} <span className="lo-in">in {CITIES[slug].name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="lo-region">
        <h2 className="lo-region-name">
          Mississauga neighbourhoods
          <span className="lo-region-count">{NEIGHBORHOOD_SLUGS.length} areas</span>
        </h2>
        <div className="lo-grid">
          {NEIGHBORHOOD_SLUGS.map((slug) => (
            <div className="lo-card" key={slug}>
              <h3 className="lo-city">{NEIGHBORHOODS[slug].name}</h3>
              <p className="lo-blurb">{NEIGHBORHOODS[slug].blurb}</p>
              <ul className="lo-links">
                {SERVICES.map((s) => (
                  <li key={s.id}>
                    <Link to={`/service/${s.id}/${slug}`}>
                      {s.title} <span className="lo-in">in {NEIGHBORHOODS[slug].name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="lo-region lo-anywhere">
        <h2 className="lo-region-name">
          Available everywhere we operate
          <span className="lo-region-count">all {CITY_COUNT} cities</span>
        </h2>
        <p className="lo-anywhere-lede">
          These three aren&apos;t tied to a neighbourhood — they run online, at your place,
          or wherever suits — so they have one page each rather than one per city. All of
          them are available in every city listed above.
        </p>
        <div className="lo-grid">
          {ANYWHERE_SERVICES.map((s) => (
            <div className="lo-card" key={s.id}>
              <h3 className="lo-city">{s.title}</h3>
              <p className="lo-blurb">{s.blurb}</p>
              <ul className="lo-links">
                <li>
                  <Link to={`/service/${s.id}`}>
                    {s.title} <span className="lo-in">across {SERVICE_AREA_LABEL}</span>
                  </Link>
                </li>
              </ul>
            </div>
          ))}
        </div>
      </div>

      <p className="lo-foot">
        Don&apos;t see your city? Book anyway — enter your address and we&apos;ll confirm
        coverage instantly. <Link to="/book">Start a booking</Link>.
      </p>
    </section>

    <FooterSection />
  </div>
);

export default Locations;
