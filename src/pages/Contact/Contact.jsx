import React from "react";
import { Link } from "react-router-dom";
import Seo from "../../components/Seo/Seo";
import ContactSection from "../../sections/ContactSection/ContactSection";
import FooterSection from "../../sections/FooterSection/FooterSection";
import { SERVICE_AREA_LABEL } from "../../data/cities";
import "./Contact.css";

const SITE = "https://www.prolper.com";

/* Re-exported from data/contact.js, which is now the single source of truth.
   They stay exported here so any existing import of
   `{ PHONE_DISPLAY, PHONE_E164 } from "pages/Contact/Contact"` keeps
   working; new code should import from data/contact.js directly.

   EMAIL is deliberately absent — see data/contact.js. The site takes written
   enquiries through the form in <ContactSection />, not over email. */
import { PHONE_DISPLAY, PHONE_E164 } from "../../data/contact.js";
export { PHONE_DISPLAY, PHONE_E164 } from "../../data/contact.js";

/* /contact — the audit asked for a real page rather than only an anchor into
 * the home page's contact section. The form itself is <ContactSection />, not
 * a copy of it: it writes to Firestore, and a second implementation would be a
 * second thing to keep correct.
 *
 * The details above the form are links, not text. The home page renders the
 * phone and email as plain spans, so a visitor on a phone cannot tap to call.
 */
const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ContactPage",
      "@id": `${SITE}/contact`,
      name: "Contact Prolper",
      url: `${SITE}/contact`,
      about: { "@id": `${SITE}/#organization` },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Contact", item: `${SITE}/contact` },
      ],
    },
  ],
};

const Contact = () => (
  <div className="ct-page">
    <Seo
      title="Contact Prolper — Support for Customers & Pros"
      description={`Get in touch with Prolper. Email, phone or send a message — we usually reply within 24 hours. Serving ${SERVICE_AREA_LABEL} and its neighbourhoods.`}
      path="/contact"
      jsonLd={JSON_LD}
    />

    <section className="ct-hero">
      <div className="ct-hero-inner">
        <h1 className="ct-title">Talk to us</h1>
        <p className="ct-sub">
          Questions about a booking, your account, or joining as a pro — we usually
          reply within 24 hours.
        </p>
      </div>
    </section>

    <section className="ct-cards-sec">
      <div className="ct-cards">
        <a className="ct-card" href="#contact-section">
          <span className="ct-card-icon"><i className="bi bi-chat-dots-fill"></i></span>
          <span className="ct-card-label">Message us</span>
          <span className="ct-card-value">Use the form below</span>
        </a>
        <a className="ct-card" href={`tel:${PHONE_E164}`}>
          <span className="ct-card-icon"><i className="bi bi-telephone-fill"></i></span>
          <span className="ct-card-label">Call us</span>
          <span className="ct-card-value">{PHONE_DISPLAY}</span>
        </a>
        <div className="ct-card ct-card-static">
          <span className="ct-card-icon"><i className="bi bi-geo-alt-fill"></i></span>
          <span className="ct-card-label">Where we are</span>
          <span className="ct-card-value">Guelph, Ontario, Canada</span>
        </div>
      </div>

      <p className="ct-note">
        Looking for something specific? See <Link to="/locations">the cities we cover</Link>,
        or <Link to="/become-a-provider">join as a pro</Link>. To start a job,
        the fastest route is <Link to="/book">a booking</Link> — you&apos;ll hear from
        matched pros directly.
      </p>
    </section>

    <ContactSection />
    <FooterSection />
  </div>
);

export default Contact;
