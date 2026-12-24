import React from "react";
import { Link } from "react-router-dom";
import {
  CITIES,
  CITY_SLUGS,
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
/* Every service, each marked with whether it has per-area pages. Since the
   December 2026 narrowing that is one service, Cleaning, and it does.

   The list is still built rather than hardcoded, and the two branches below
   are still here, because the shape is the point: a service either has
   per-area pages (LOCAL_SERVICE_IDS → links to its city page) or does not
   (→ links to its single page, which covers every city). Collapsing that to
   the one case would have to be rebuilt the moment a second service returns.

   Historical note, since it is the kind of thing that gets re-litigated: an
   earlier version tagged the no-per-area services "All areas" to make the
   distinction visible. On a Mississauga card it read as an error, and it is a
   distinction the visitor never needed. Don't re-add it. */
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
      description: `The parts of ${SERVICE_AREA_LABEL} Prolper serves.`,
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
      title={`Service Areas in ${SERVICE_AREA_SHORT} | Prolper`}
      description={`Every part of ${SERVICE_AREA_LABEL} Prolper covers — house, condo, rental, office and commercial cleaning, booked in minutes.`}
      path="/locations"
      jsonLd={JSON_LD}
    />

    <section className="lo-hero">
      <div className="lo-hero-inner">
        <h1 className="lo-title">Find a local pro where you live</h1>
        <p className="lo-sub">
          Prolper covers {SERVICE_AREA_LABEL} and the neighbourhoods below. Every service is
          available across the city — pick your area to see the pros working it.
        </p>
      </div>
    </section>

    <section className="lo-body">
      {CITY_SLUGS.map((slug) => (
        <div className="lo-region" key={slug}>
          <h2 className="lo-region-name">
            {CITIES[slug].name}
            <span className="lo-region-count">all {SERVICES.length} services</span>
          </h2>
          <div className="lo-grid">
            <div className="lo-card lo-card-city">
              <h3 className="lo-city">{CITIES[slug].name}</h3>
              <p className="lo-blurb">{CITIES[slug].blurb}</p>
              <ul className="lo-links">
                {SERVICES.map((s) => (
                  <li key={s.id}>
                    {/* Always the service page, never /service/x/mississauga:
                        with one city served those are the same page, and that
                        path now 301s here. Linking a redirect wastes a hop. */}
                    <Link to={`/service/${s.id}`}>
                      {s.title} <span className="lo-in">in {CITIES[slug].name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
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
