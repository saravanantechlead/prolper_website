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
/* All eight services, in the site's usual order, each marked with whether it
   has per-area pages.

   Every card lists all eight and every row reads the same: "Tutor in
   Mississauga". A visitor on a city card wants to know what they can book
   there, and all eight are bookable in every city we serve.

   The difference is only where the link goes. The five LOCAL_SERVICE_IDS link
   to their city page; CPA, Tutor and Fitness Coach have no per-area pages
   (delivered online or wherever suits), so they link to their one page, which
   covers every city. An earlier version tagged those three "All areas" to
   make that distinction visible — on a Mississauga card it read as an error,
   and the distinction is one the visitor never needed. */
const SERVICES = ALL_SERVICE_IDS.map((id) => ({
  ...SERVICE_CONTENT[id],
  local: LOCAL_SERVICE_IDS.includes(id),
}));

/* One service row. `place` is the city or neighbourhood the card is for. */
const ServiceLink = ({ s, slug, place }) => (
  <Link to={s.local ? `/service/${s.id}/${slug}` : `/service/${s.id}`}>
    {s.title} <span className="lo-in">in {place}</span>
  </Link>
);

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
      description={`Every city Prolper covers across ${SERVICE_AREA_LABEL} — all 8 services, from handyman and cleaning to tutoring, booked in minutes.`}
      path="/locations"
      jsonLd={JSON_LD}
    />

    <section className="lo-hero">
      <div className="lo-hero-inner">
        <h1 className="lo-title">Find a local pro where you live</h1>
        <p className="lo-sub">
          Prolper covers {CITY_COUNT} cities across {SERVICE_AREA_LABEL}. Every service is
          available in every city below — pick yours to see the pros working it.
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
                      {/* Local links carry the city name as well as the
                          service: "Handyman" repeated 19 times tells a crawler
                          (and a screen reader running through the list) nothing
                          about where any of them go. */}
                      <ServiceLink s={s} slug={slug} place={CITIES[slug].name} />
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
                    <ServiceLink s={s} slug={slug} place={NEIGHBORHOODS[slug].name} />
                  </li>
                ))}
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
