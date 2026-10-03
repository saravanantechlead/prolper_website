import React from "react";
import { Link } from "react-router-dom";
import Seo from "../../components/Seo/Seo";
import FooterSection from "../../sections/FooterSection/FooterSection";
import { SERVICES } from "../../data/siteContent";
import { SERVICE_AREA_LABEL } from "../../data/cities";
import { NEIGHBORHOOD_SLUGS } from "../../data/neighborhoods";
import "./About.css";

const SITE = "https://www.prolper.com";

/* Copy here is the Prolper app's own About and How-It-Works screens
   (customer app: lib/i18n/en.i18n.json, keys `about.*` and `howItWorksV2.*`),
   so the site and the app tell the same story in the same words. If the app
   changes that copy, change it here too. */
const STEPS = [
  { n: "1", title: "Post your job", desc: "Pick a service, describe what you need, and choose your preferred date and time." },
  { n: "2", title: "Get matched", desc: "Receive responses from up to 3 verified local service providers." },
  { n: "3", title: "Compare & choose", desc: "Compare estimates, chat or call, and pick the provider that's right for you." },
  { n: "4", title: "Get it done & pay", desc: "Your pro completes the work and you pay securely through the app." },
];

const STANDARD = [
  { icon: "bi-people-fill", title: "Unbiased matching", desc: "Providers don't pay us for placement, so a match reflects your job — not a referral fee." },
  { icon: "bi-geo-alt-fill", title: "Local first", desc: `Every pro works the area they're matched to, right across ${SERVICE_AREA_LABEL}.` },
  { icon: "bi-shield-lock-fill", title: "Privacy protected", desc: "Your contact details stay in the app. We don't hand them to providers." },
  { icon: "bi-star-fill", title: "Trusted reviews", desc: "Ratings come only from customers who actually booked and paid for the job." },
];

/* The comparison that was already on this page, kept because it is the
   clearest statement of what Prolper is for — rebuilt as a real table with
   tokens instead of hardcoded red inline styles. */
const COMPARISON = [
  { criteria: "Who you're referred to", others: "May be misleading or fake.", prolper: "Matched by algorithm, not by who paid to be listed." },
  { criteria: "Source of ratings", others: "May not come from a real customer.", prolper: "Given exclusively by customers who booked the job." },
  { criteria: "Monetary incentives", others: "Referrers may earn commission on referrals.", prolper: "No revenue share for referring a provider." },
  { criteria: "Accountability", others: "No consequence for poor quality.", prolper: "Providers can be delisted after investigation." },
  { criteria: "Your data", others: "Your information may be passed around.", prolper: "Contact details aren't shared with providers." },
  { criteria: "Availability", others: "One provider, who may not be free when you need them.", prolper: "Requests go to several providers at once." },
];

const ABOUT_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "AboutPage",
      "@id": `${SITE}/about`,
      name: "About Prolper",
      url: `${SITE}/about`,
      /* Tied to the Organization declared in index.html so this page
         reinforces that entity rather than describing a second one. */
      mainEntity: { "@id": `${SITE}/#organization` },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "About", item: `${SITE}/about` },
      ],
    },
  ],
};

const About = () => (
  <div className="ab-page">
    <Seo
      title="About Prolper — Local Pros, Booked in Minutes"
      description={`Rated local pros in ${SERVICE_AREA_LABEL} — ${SERVICES.length} service categories, upfront estimates and secure in-app payment.`}
      path="/about"
      jsonLd={ABOUT_JSON_LD}
    />

    <section className="ab-hero">
      <div className="ab-hero-inner">
        <span className="ab-eyebrow">About Prolper</span>
        <h1 className="ab-title">Find your Pro Helper</h1>
        <p className="ab-sub">
          With just a few clicks, Prolper connects you with local service providers
          based on your location and your preferred date and time — at home, for your
          business, or for your personal needs.
        </p>
        <div className="ab-stats">
          <div className="ab-stat"><b>{SERVICES.length}</b><span>service categories</span></div>
          <div className="ab-stat"><b>{NEIGHBORHOOD_SLUGS.length}</b><span>neighbourhoods</span></div>
          <div className="ab-stat"><b>3</b><span>quotes per job</span></div>
        </div>
      </div>
    </section>

    <section className="ab-sec ab-mission">
      <div className="ab-inner ab-narrow">
        <h2 className="ab-h2">Simplifying your search</h2>
        <p>
          Finding a reliable service provider is harder than it should be. Between search
          engines, referrals, ratings and reviews, it is genuinely difficult to tell which
          businesses are trustworthy and which are simply the best at being found.
        </p>
        <p>
          Prolper exists to close that gap. Tell us what you need and when, and we put the
          request in front of local professionals in that category at the same time. You
          get real responses with upfront estimates, from people who work your area —
          and you decide.
        </p>
      </div>
    </section>

    <section className="ab-sec ab-alt">
      <div className="ab-inner">
        <h2 className="ab-h2 ab-center">How Prolper works</h2>
        <p className="ab-lede">Four steps, start to finish.</p>
        <ol className="ab-steps">
          {STEPS.map((s) => (
            <li className="ab-step" key={s.n}>
              <span className="ab-step-n" aria-hidden="true">{s.n}</span>
              <h3 className="ab-step-title">{s.title}</h3>
              <p className="ab-step-desc">{s.desc}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>

    <section className="ab-sec">
      <div className="ab-inner">
        <h2 className="ab-h2 ab-center">The Prolper standard</h2>
        <p className="ab-lede">What we hold ourselves to.</p>
        <div className="ab-grid">
          {STANDARD.map((c) => (
            <div className="ab-card" key={c.title}>
              <span className="ab-card-icon"><i className={`bi ${c.icon}`}></i></span>
              <h3 className="ab-card-title">{c.title}</h3>
              <p className="ab-card-desc">{c.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>

    <section className="ab-sec ab-alt">
      <div className="ab-inner">
        <h2 className="ab-h2 ab-center">Ready to know the difference?</h2>
        <p className="ab-lede">Prolper next to an ordinary referral or search result.</p>
        <div className="ab-table-wrap">
          <table className="ab-table">
            <caption className="ab-sr-only">
              Comparison of a referral or online search against Prolper, across six criteria.
            </caption>
            <thead>
              <tr>
                <th scope="col">Criteria</th>
                <th scope="col">Referral / online search</th>
                <th scope="col" className="ab-col-brand">Prolper</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON.map((r) => (
                <tr key={r.criteria}>
                  <th scope="row">{r.criteria}</th>
                  <td>{r.others}</td>
                  <td className="ab-col-brand">{r.prolper}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section className="ab-sec ab-cta-sec">
      <div className="ab-inner ab-narrow ab-center">
        <h2 className="ab-h2">Join Prolper and see the difference</h2>
        <p>
          Free to join, and you only ever pay for the job you agree to.
        </p>
        <div className="ab-cta-row">
          <Link className="ab-btn ab-btn-primary" to="/book">Book a service</Link>
          <Link className="ab-btn" to="/become-a-provider">Join as a pro</Link>
        </div>
        <p className="ab-fine">
          Not sure we cover you? See <Link to="/locations">the areas we serve</Link>.
        </p>
      </div>
    </section>

    <FooterSection />
  </div>
);

export default About;
