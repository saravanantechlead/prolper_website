import React from "react";
import { Link } from "react-router-dom";
import Seo from "../../components/Seo/Seo";
import FooterSection from "../../sections/FooterSection/FooterSection";
import { POSTS, HAS_POSTS } from "../../data/blog";
import { SERVICE_AREA_LABEL } from "../../data/cities";
import "./Blog.css";

const SITE = "https://www.prolper.com";

/* /blog — the index.
 *
 * With no posts it renders an honest empty state and is marked noindex, and
 * src/data/routes.js keeps it out of the sitemap. Publishing the first post in
 * src/data/blog.js flips all three at once. An indexed, linked, listed empty
 * page is worse than no page: it is a thin result that teaches Google
 * something false about the site.
 *
 * The JSON-LD is only emitted once there is something to describe — a Blog
 * node with an empty blogPost array is a claim with nothing behind it.
 */
const blogJsonLd = () => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Blog",
      "@id": `${SITE}/blog`,
      name: "The Prolper Blog",
      url: `${SITE}/blog`,
      publisher: { "@id": `${SITE}/#organization` },
      blogPost: POSTS.map((p) => ({
        "@type": "BlogPosting",
        headline: p.title,
        description: p.description,
        datePublished: p.date,
        url: `${SITE}/blog/${p.slug}`,
      })),
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE}/blog` },
      ],
    },
  ],
});

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric" });

const Blog = () => (
  <div className="bl-page">
    <Seo
      title="The Prolper Blog — Home Service Guides & Costs"
      description={`Guides, cost breakdowns and how-tos for home and personal services across ${SERVICE_AREA_LABEL}.`}
      path="/blog"
      noindex={!HAS_POSTS}
      jsonLd={HAS_POSTS ? blogJsonLd() : undefined}
    />

    <section className="bl-hero">
      <div className="bl-hero-inner">
        <span className="bl-eyebrow">Blog</span>
        <h1 className="bl-title">Guides for getting it done</h1>
        <p className="bl-sub">
          What things cost, how to prepare, and how to pick the right pro — for homes
          and businesses across {SERVICE_AREA_LABEL}.
        </p>
      </div>
    </section>

    <section className="bl-body">
      {HAS_POSTS ? (
        <div className="bl-grid">
          {POSTS.map((p) => (
            <article className="bl-card" key={p.slug}>
              <h2 className="bl-card-title">
                <Link to={`/blog/${p.slug}`}>{p.title}</Link>
              </h2>
              <p className="bl-card-desc">{p.description}</p>
              <p className="bl-card-meta">
                <time dateTime={p.date}>{formatDate(p.date)}</time>
                {p.readingMinutes ? <span> · {p.readingMinutes} min read</span> : null}
              </p>
            </article>
          ))}
        </div>
      ) : (
        <div className="bl-empty">
          <span className="bl-empty-icon" aria-hidden="true">
            <i className="bi bi-card-text"></i>
          </span>
          <h2 className="bl-empty-title">Nothing published yet</h2>
          <p className="bl-empty-text">
            We&apos;re putting together guides on what local services actually cost,
            how to prepare for a visit, and how to tell a good pro from a cheap quote.
            First pieces are on the way.
          </p>
          <p className="bl-empty-text">
            In the meantime, every service page carries pricing context and answers to
            the questions people ask most.
          </p>
          <div className="bl-empty-actions">
            <Link className="bl-btn bl-btn-primary" to="/services">Browse services</Link>
            <Link className="bl-btn" to="/locations">See where we work</Link>
          </div>
        </div>
      )}
    </section>

    <FooterSection />
  </div>
);

export default Blog;
