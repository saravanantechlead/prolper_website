import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import BookingFlow from "../../components/BookingFlow/BookingFlow";
import useQrLinks from "../../hooks/useQrLinks";
import { SERVICE_CONTENT, relatedServices, ALL_SERVICE_IDS } from "../../data/services";
import { useServiceStatus } from "../../hooks/useServiceManifest";
import { NEIGHBORHOODS, NEIGHBORHOOD_SLUGS, LOCAL_SERVICE_IDS } from "../../data/neighborhoods";
import { CITIES, CITY_SLUGS, SERVICE_AREA_LABEL, SERVICE_AREA_SHORT } from "../../data/cities";
import useAppLinks from "../../hooks/useAppLinks";
import { trackStoreOpened } from "../../analytics";
import { trackServiceViewed, trackHelpOpened } from "../../analytics";
import Seo from "../../components/Seo/Seo";
import FooterSection from "../../sections/FooterSection/FooterSection";
import "./ServiceLanding.css";

const SITE = "https://www.prolper.com";

const ServiceLanding = () => {
  const { id, area } = useParams();
  const appLinks = useAppLinks();
  const qr = useQrLinks();
  const { isEnabled } = useServiceStatus();
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => { window.scrollTo(0, 0); setOpenFaq(0); }, [id, area]);

  // This page is the only place on the site where someone looks at one specific
  // service rather than browsing a grid — which is exactly what Meta's
  // ViewContent means, so it's the one that has to fire here.
  useEffect(() => {
    if (id) trackServiceViewed(id, area ? "area_page" : "service_page");
  }, [id, area]);

  const svc = SERVICE_CONTENT[id];

  /* A service can be listed and not currently bookable. The page stays whole —
     copy, FAQs, sitemap entry, ranking — and only the booking funnel closes.
     Deleting these pages would throw away the search positions they hold, and
     they are expensive to win back when the service reopens. */
  const bookable = isEnabled(id);
  const openServices = ALL_SERVICE_IDS
    .filter((sid) => sid !== id && isEnabled(sid))
    .map((sid) => SERVICE_CONTENT[sid])
    .filter(Boolean);

  if (!svc) {
    return (
      <div className="nh-page sl-page">
        <Seo title="Service not found | Prolper" description="Browse local services on Prolper." path={`/service/${id || ""}`} noindex />
        <div className="sl-notfound">
          <i className="bi bi-search"></i>
          <h1>Service not found</h1>
          <p>We couldn't find that service. Browse everything Prolper offers instead.</p>
          <Link to="/#services" className="sl-btn sl-btn-primary">Browse services</Link>
        </div>
      </div>
    );
  }

  // Optional place dimension on /service/:id/:area. One route, two tiers:
  // a served city (cities.js) or a Mississauga neighbourhood (neighborhoods.js).
  // Slugs are guaranteed not to collide — neighborhoods.js throws if they do.
  /* Only LOCAL_SERVICE_IDS have per-area pages. Without this check, a path
     like /service/<unlisted>/toronto rendered a complete page in the browser
     while firebase.json served it with a 404 — nothing links there, but the
     client and the server should not disagree about whether a page exists.
     (The case that found this was /service/tutor/toronto, back when Tutor
     was a service.) */
  const areaAllowed = LOCAL_SERVICE_IDS.includes(svc.id);
  const city = area && areaAllowed ? CITIES[area] : null;
  const hood = area && areaAllowed && !city ? NEIGHBORHOODS[area] : null;
  if (area && !city && !hood) {
    return (
      <div className="nh-page sl-page">
        <Seo title="Area not found | Prolper" description="Browse local services on Prolper." path={`/service/${svc.id}`} noindex />
        <div className="sl-notfound">
          <i className="bi bi-geo-alt"></i>
          <h1>Area not found</h1>
          <p>We couldn't find that area. See {svc.title} across {SERVICE_AREA_LABEL} instead.</p>
          <Link to={`/service/${svc.id}`} className="sl-btn sl-btn-primary">{svc.title} in {SERVICE_AREA_SHORT}</Link>
        </div>
      </div>
    );
  }
  const place = city ? city.name : hood ? hood.name : SERVICE_AREA_LABEL;
  const path = area ? `/service/${svc.id}/${area}` : `/service/${svc.id}`;
  const isLocalSvc = LOCAL_SERVICE_IDS.includes(svc.id);

  const related = relatedServices(svc.id, 4);

  const STEPS = [
    { icon: "bi-download",       title: "Download Prolper",        desc: "Get the free app from the App Store or Google Play." },
    { icon: "bi-search",         title: `Search "${svc.title}"`,   desc: "Pick this service and set your location, date, and time." },
    { icon: "bi-chat-dots-fill", title: "Connect with a pro",      desc: "Chat or call, receive an estimate, and pay to confirm." },
    { icon: "bi-star-fill",      title: "Get it done & rate",      desc: "Your pro completes the job, then you leave a review." },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: svc.title,
        serviceType: svc.title,
        description: svc.intro,
        areaServed: city
          ? { "@type": "City", name: city.name, containedInPlace: { "@type": "AdministrativeArea", name: "Ontario, Canada" } }
          : hood
          ? { "@type": "Place", name: `${hood.name}, Mississauga`, containedInPlace: { "@type": "City", name: "Mississauga" } }
          : CITY_SLUGS.map((s) => ({ "@type": "City", name: CITIES[s].name })),
        provider: { "@type": "Organization", name: "Prolper", url: `${SITE}/` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Services", item: `${SITE}/#services` },
          { "@type": "ListItem", position: 3, name: svc.title, item: `${SITE}/service/${svc.id}` },
          ...(city ? [{ "@type": "ListItem", position: 4, name: city.name, item: `${SITE}${path}` }] : []),
          ...(hood ? [
            { "@type": "ListItem", position: 4, name: "Mississauga", item: `${SITE}/service/${svc.id}/mississauga` },
            { "@type": "ListItem", position: 5, name: hood.name, item: `${SITE}${path}` },
          ] : []),
        ],
      },
      ...(svc.faqs.length
        ? [{
            "@type": "FAQPage",
            mainEntity: svc.faqs.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          }]
        : []),
    ],
  };

  return (
    <div className="nh-page sl-page" style={{ "--sl-accent": svc.accent }}>
      <Seo
        title={city
          ? `${svc.title} in ${city.name}, ON | Book a Local Pro | Prolper`
          : hood
          ? `${svc.title} in ${hood.name}, Mississauga | Book a Local Pro | Prolper`
          : `${svc.title} in ${SERVICE_AREA_SHORT} | Book a Local Pro | Prolper`}
        /* Kept under ~155 chars: Google truncates the snippet past roughly
           that, and these ran to 218. The city blurb stays because it is the
           only thing making 95 otherwise-identical descriptions unique — a
           near-duplicate on every city page is its own Search Console warning.
           Longest combination lands at 147; scripts/prerender.mjs warns if new
           data pushes any page over 160. svc.metaDescription (not svc.intro)
           for the same reason: intro is on-page copy and runs ~190. */
        description={city
          ? `Book ${svc.title.toLowerCase()} services in ${city.name}, ON — ${city.blurb}. Rated local pros, upfront estimates, pay in-app.`
          : hood
          ? `Book ${svc.title.toLowerCase()} services in ${hood.name}, Mississauga. Rated local pros who work your area — upfront estimates, pay in-app.`
          : svc.metaDescription}
        path={path}
        jsonLd={jsonLd}
      />

      {/* HERO */}
      <section className="sl-hero">
        <div className="sl-hero-inner">
          <nav className="sl-crumbs sl-crumbs-full" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <i className="bi bi-chevron-right"></i>
            <Link to="/#services">Services</Link>
            <i className="bi bi-chevron-right"></i>
            {area ? <Link to={`/service/${svc.id}`}>{svc.title}</Link> : <span>{svc.title}</span>}
            {city && (<><i className="bi bi-chevron-right"></i><span>{city.name}</span></>)}
            {hood && (<>
              <i className="bi bi-chevron-right"></i>
              <Link to={`/service/${svc.id}/mississauga`}>Mississauga</Link>
              <i className="bi bi-chevron-right"></i><span>{hood.name}</span>
            </>)}
          </nav>

          <div className="sl-hero-left">
            <span className="sl-badge">
              <i className={`bi ${svc.icon}`}></i>
              {svc.category}
            </span>
            <h1 className="sl-title">{svc.title} in {place}</h1>
            <p className="sl-desc">{svc.intro}</p>
            {city && (
              <p className="sl-desc sl-hood-context">
                {city.context} Prolper connects you with {svc.title.toLowerCase()} pros who already work in {city.name}. Book online and a local pro sends you a quote.
              </p>
            )}
            {hood && (
              <p className="sl-desc sl-hood-context">
                {hood.context} Prolper connects you with {svc.title.toLowerCase()} pros who serve {hood.name} and the surrounding Mississauga area. Book online and a local pro sends you a quote.
              </p>
            )}

            <div className="sl-cta">
              <a href={appLinks.customer_ios} className="sl-store-btn" target="_blank" rel="noopener noreferrer" onClick={() => trackStoreOpened("ios", "service_landing_hero", "customer")}>
                <i className="bi bi-apple"></i>
                <div><small>Download on the</small><strong>App Store</strong></div>
              </a>
              <a href={appLinks.customer_android} className="sl-store-btn" target="_blank" rel="noopener noreferrer" onClick={() => trackStoreOpened("android", "service_landing_hero", "customer")}>
                <i className="bi bi-google-play"></i>
                <div><small>GET IT ON</small><strong>Google Play</strong></div>
              </a>
            </div>
            <p className="sl-cta-note">
              {/* Pick icons from the subset only. The icon font is subsetted to
                  the glyphs the site actually uses, so anything outside it
                  renders as a blank box — gen-icon-css.mjs fails the build on
                  that, and it scans comments too, so don't name a missing glyph
                  here either. */}
              <i className={`bi ${bookable ? "bi-patch-check-fill" : "bi-hourglass-split"}`}></i>
              {bookable ? (
                <>Book <strong>{svc.title}</strong> online in minutes, then finish in the app with secure payment.</>
              ) : (
                <><strong>{svc.title}</strong> is not open for booking yet. Everything below is what it will cover when it is.</>
              )}
            </p>

            {qr?.customer && (
              <div className="sl-qr">
                <img src={qr.customer} alt="Scan to download the Prolper app" width="240" height="240" loading="lazy" />
                <div className="sl-qr-text">
                  <strong>Scan to get the Prolper app</strong>
                  <span>Book in seconds and finish your request right in the app: chat, quote and pay.</span>
                </div>
              </div>
            )}
          </div>

          <div className="sl-hero-right sl-hero-book">
            <div className="sl-bookcard" id="sl-book">
              <div className="sl-bookcard-head">
                <div className="sl-bookcard-title">
                  <span className="sl-bookcard-ic"><i className={`bi ${svc.icon}`}></i></span>
                  <div>
                    <span className="sl-bookcard-kicker">
                      {bookable ? `Book ${svc.title}` : `${svc.title} — coming soon`}
                    </span>
                    <strong>{bookable ? "Request a local pro" : "Not yet taking bookings"}</strong>
                  </div>
                </div>
                {bookable && (
                  <ul className="sl-bookcard-trust">
                    <li><i className="bi bi-lightning-charge-fill"></i> Free to request</li>
                    <li><i className="bi bi-people-fill"></i> Matched in minutes</li>
                    <li><i className="bi bi-shield-lock-fill"></i> Pay securely in-app</li>
                  </ul>
                )}
              </div>
              {bookable ? (
                <BookingFlow variant="card" initialServiceId={svc.id} accent={svc.accent} />
              ) : (
                /* No booking form, and no email capture we have nowhere to send.
                   The app is the honest next step: it is where the service will
                   appear first when it opens. */
                <div className="sl-soon">
                  <p className="sl-soon-lead">
                    We are not matching {svc.title.toLowerCase()} pros in {SERVICE_AREA_SHORT} just yet.
                    Get the app and you will see it the day it opens.
                  </p>
                  <div className="sl-soon-alt">
                    <span>Available now:</span>
                    <ul>
                      {openServices.map((o) => (
                        <li key={o.id}>
                          <Link to={`/service/${o.id}`}>{o.title}</Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* WHAT'S INCLUDED */}
      {svc.included.length > 0 && (
        <section className="sl-included-sec">
          <div className="nh-section-inner">
            <div className="sl-head">
              <span className="sl-head-eyebrow">What you can book</span>
              <h2 className="sl-head-title">{svc.title} services in {place}</h2>
            </div>
            <ul className="sl-included">
              {svc.included.map((item) => (
                <li key={item}><i className="bi bi-check-circle-fill"></i> {item}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* HOW TO BOOK */}
      <section className="sl-steps">
        <div className="nh-section-inner">
          <div className="sl-head">
            <span className="sl-head-eyebrow">Getting started</span>
            <h2 className="sl-head-title">How to book {svc.title}</h2>
          </div>
          <div className="sl-steps-grid">
            {STEPS.map((s, i) => (
              <div className="sl-step" key={s.title}>
                <span className="sl-step-num">{i + 1}</span>
                <span className="sl-step-icon"><i className={`bi ${s.icon}`}></i></span>
                <h3 className="sl-step-title">{s.title}</h3>
                <p className="sl-step-desc">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      {svc.faqs.length > 0 && (
        <section className="sl-faq">
          <div className="nh-section-inner">
            <div className="sl-head">
              <span className="sl-head-eyebrow">Questions</span>
              <h2 className="sl-head-title">{svc.title} FAQs in {place}</h2>
            </div>
            <div className="sl-faq-list">
              {svc.faqs.map((f, i) => (
                <div className={`sl-faq-item ${openFaq === i ? "is-open" : ""}`} key={f.q}>
                  <button className="sl-faq-q" onClick={() => {
                    if (openFaq !== i) trackHelpOpened(f.q, "service_landing");
                    setOpenFaq(openFaq === i ? -1 : i);
                  }}>
                    <span>{f.q}</span>
                    <i className={`bi ${openFaq === i ? "bi-dash-lg" : "bi-plus-lg"}`}></i>
                  </button>
                  <div className="sl-faq-a"><p>{f.a}</p></div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* AREAS WE SERVE (internal linking for local SEO) */}
      {isLocalSvc && (
        <section className="sl-areas">
          <div className="nh-section-inner">
            <div className="sl-head">
              <span className="sl-head-eyebrow">Areas we serve</span>
              <h2 className="sl-head-title">{svc.title} across {SERVICE_AREA_LABEL}</h2>
            </div>

            {/* Neighbourhood tier only. The city tier is gone: with
                Mississauga the sole city served, /service/<svc>/mississauga is
                the same page as this one and now 301s onto it, so linking it
                would point at a redirect. See src/data/neighborhoods.js. */}
            <div className="sl-areas-region">
              <h3 className="sl-areas-region-name">{SERVICE_AREA_LABEL} neighbourhoods</h3>
              <div className="sl-areas-grid">
                {hood && (
                  <Link to={`/service/${svc.id}`} className="sl-area-link">
                    <i className="bi bi-geo-alt"></i> {svc.title} in all of {SERVICE_AREA_LABEL}
                  </Link>
                )}
                {NEIGHBORHOOD_SLUGS.filter((s) => s !== area).map((s) => (
                  <Link key={s} to={`/service/${svc.id}/${s}`} className="sl-area-link">
                    <i className="bi bi-geo-alt"></i> {svc.title} in {NEIGHBORHOODS[s].name}
                  </Link>
                ))}
              </div>
            </div>

            {area && (
              <p className="sl-areas-all">
                <Link to={`/service/${svc.id}`}>See {svc.title.toLowerCase()} across {SERVICE_AREA_LABEL} →</Link>
              </p>
            )}
          </div>
        </section>
      )}

      {/* RELATED */}
      {related.length > 0 && (
        <section className="sl-related">
          <div className="nh-section-inner">
            <div className="sl-head">
              <span className="sl-head-eyebrow">Explore more</span>
              <h2 className="sl-head-title">Other local services</h2>
            </div>
            <div className="sl-related-grid">
              {related.map((r) => (
                <Link key={r.id} to={`/service/${r.id}`} className="sl-related-card">
                  <span className="sl-related-icon"><i className={`bi ${r.icon}`}></i></span>
                  <span className="sl-related-name">{r.title}</span>
                  <i className="bi bi-arrow-right"></i>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FINAL CTA */}
      <section className="sl-final" id="download-section">
        <div className="nh-section-inner">
          <div className="sl-final-card">
            <h2 className="sl-final-title">
              {bookable ? `Ready to book ${svc.title}?` : `${svc.title} is coming to ${SERVICE_AREA_SHORT}`}
            </h2>
            <p className="sl-final-sub">
              {bookable
                ? "Request a local pro online in minutes. No app needed to start."
                : "We are not matching pros for this service yet. The app is where it will open first."}
            </p>
            {bookable && (
              <div className="sl-book-cta">
                <Link to={`/book/${svc.id}`} className="sl-book-btn sl-book-btn-light">
                  <i className="bi bi-calendar-check"></i> Book {svc.title} now
                </Link>
              </div>
            )}
            <div className="sl-cta">
              <a href={appLinks.customer_ios} className="sl-store-btn sl-store-light" target="_blank" rel="noopener noreferrer" onClick={() => trackStoreOpened("ios", "service_landing_final", "customer")}>
                <i className="bi bi-apple"></i>
                <div><small>Download on the</small><strong>App Store</strong></div>
              </a>
              <a href={appLinks.customer_android} className="sl-store-btn sl-store-light" target="_blank" rel="noopener noreferrer" onClick={() => trackStoreOpened("android", "service_landing_final", "customer")}>
                <i className="bi bi-google-play"></i>
                <div><small>GET IT ON</small><strong>Google Play</strong></div>
              </a>
            </div>
          </div>
        </div>
      </section>

      <FooterSection />
    </div>
  );
};

export default ServiceLanding;
