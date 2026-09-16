import React from "react";
import { Link } from "react-router-dom";
import Seo from "../../components/Seo/Seo";
import FooterSection from "../../sections/FooterSection/FooterSection";
import "./NotFound.css";

/* The 404 page.
 *
 * Pre-rendered to dist/404.html, which Firebase Hosting serves — with an
 * actual 404 status — for any path that matches neither a file nor one of the
 * app-shell rewrites in firebase.json. Before this existed, every unknown URL
 * was rewritten to index.html and came back 200 with a full copy of the home
 * page: a soft-404 on every typo, and /about/ silently showing the home page.
 *
 * The same component is the router's catch-all, so a bad link followed inside
 * the app lands here too instead of on a blank screen.
 */
const NotFound = () => (
  <div className="nf-page">
    <Seo
      title="Page not found | Prolper"
      description="This page doesn't exist. Find a local pro, browse services, or see where Prolper works."
      path="/404"
      noindex
    />
    <section className="nf-body">
      <p className="nf-code" aria-hidden="true">404</p>
      <h1 className="nf-title">We couldn&apos;t find that page</h1>
      <p className="nf-text">
        The link may be old, or the address may have a typo. Here&apos;s where most
        people are headed:
      </p>
      <div className="nf-actions">
        <Link className="nf-btn nf-btn-primary" to="/">Go to the home page</Link>
        <Link className="nf-btn" to="/services">Browse services</Link>
        <Link className="nf-btn" to="/locations">Service areas</Link>
      </div>
      <p className="nf-help">
        Still stuck? <Link to="/contact">Contact us</Link>.
      </p>
    </section>
    <FooterSection />
  </div>
);

export default NotFound;
