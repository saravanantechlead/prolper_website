import React, { useState } from "react";
import { Link } from "react-router-dom";
import useAppLinks from "../../hooks/useAppLinks";
import useQrLinks from "../../hooks/useQrLinks";
import { trackStoreOpened } from "../../analytics";
/* Phone screenshots as responsive WebP. The originals were 1408x3054 PNGs
   (2.9 MB and 4.8 MB) rendering into a 276px-wide frame — ~26x more pixels
   than any screen can show. Widths cover 1x/2x/3x of that frame. */
import customerApp420 from "../../assets/iphone-customer-420.webp";
import customerApp560 from "../../assets/iphone-customer-560.webp";
import customerApp840 from "../../assets/iphone-customer-840.webp";
import businessApp420 from "../../assets/iphone-pro-420.webp";
import businessApp560 from "../../assets/iphone-pro-560.webp";
import businessApp840 from "../../assets/iphone-pro-840.webp";

const customerAppImg = customerApp560;
const businessAppImg = businessApp560;
const CUSTOMER_SRCSET = `${customerApp420} 420w, ${customerApp560} 560w, ${customerApp840} 840w`;
const PRO_SRCSET = `${businessApp420} 420w, ${businessApp560} 560w, ${businessApp840} 840w`;
// The frame is a fixed ~276px column, so one size hint covers every viewport.
const PHONE_SIZES = "276px";
import "./GetAppSection.css";

/* App-brand tiles live in /public (spaces encoded). */
const CUSTOMER_ICON = "/prolper-customer-icon-384.webp";
const CUSTOMER_ICON_SRCSET =
  "/prolper-customer-icon-192.webp 192w, /prolper-customer-icon-384.webp 384w";
const PRO_ICON = "/prolper-pro-icon-384.webp";
const PRO_ICON_SRCSET =
  "/prolper-pro-icon-192.webp 192w, /prolper-pro-icon-384.webp 384w";

const VARIANTS = {
  customer: {
    label: "For customers",
    badgeIcon: "bi-person-fill",
    title: "Looking for a service?",
    lead: "Book a local cleaner in minutes. Homes, condos, rentals, offices and commercial space, all on Prolper.",
    appImg: customerAppImg,
    icon: CUSTOMER_ICON,
    iconSrcSet: CUSTOMER_ICON_SRCSET,
    iconAlt: "Prolper, the customer app",
    accent: "var(--brand-strong)",
    perks: [
      { icon: "bi-grid-1x2-fill",   text: "Browse services and book in a few taps" },
      { icon: "bi-chat-dots-fill",  text: "Chat or call your pro, get a clear estimate" },
      { icon: "bi-shield-lock-fill", text: "Pay securely in-app, no cash, no surprises" },
      { icon: "bi-star-fill",       text: "Rate every job and help your neighbours" },
    ],
    ios: "customer_ios",
    android: "customer_android",
  },
  pro: {
    label: "For service pros",
    badgeIcon: "bi-briefcase-fill",
    title: "Prolper Pro",
    lead: "Turn your skills into income. Receive job requests, manage your schedule, and grow your client base.",
    appImg: businessAppImg,
    icon: PRO_ICON,
    iconSrcSet: PRO_ICON_SRCSET,
    iconAlt: "Prolper Pro, the provider app",
    accent: "var(--legacy-4f46e5)",
    perks: [
      { icon: "bi-inbox-fill",      text: "Receive job requests from nearby customers" },
      { icon: "bi-calendar2-check", text: "Work on your own schedule, accept what you want" },
      { icon: "bi-wallet2",         text: "Get paid securely, no chasing invoices" },
      { icon: "bi-graph-up-arrow",  text: "Build ratings that win you more work" },
    ],
    ios: "business_ios",
    android: "business_android",
    learnMore: "/become-a-provider",
  },
};

const GetAppSection = () => {
  const [variant, setVariant] = useState("customer");
  const v = VARIANTS[variant];
  const appLinks = useAppLinks();
  const qr = useQrLinks();
  const qrUrl = variant === "customer" ? qr.customer : qr.business;

  return (
    <section className="nh-getapp" id="get-app" style={{ "--accent": v.accent }}>
      <div className="nh-getapp-blob nh-getapp-blob-a" aria-hidden="true" />
      <div className="nh-getapp-blob nh-getapp-blob-b" aria-hidden="true" />

      <div className="nh-getapp-head nh-animate">
        {/* Switch */}
        <div className="nh-getapp-toggle" data-active={variant} role="tablist" aria-label="Choose app">
          <span className="nh-getapp-thumb" aria-hidden="true"></span>
          <button
            className={`nh-getapp-tab ${variant === "customer" ? "active" : ""}`}
            onClick={() => setVariant("customer")}
            role="tab"
            aria-selected={variant === "customer"}
          >
            <i className="bi bi-person-fill"></i> Prolper
          </button>
          <button
            className={`nh-getapp-tab ${variant === "pro" ? "active" : ""}`}
            onClick={() => setVariant("pro")}
            role="tab"
            aria-selected={variant === "pro"}
          >
            <i className="bi bi-briefcase-fill"></i> Pro
          </button>
        </div>
      </div>

      <div className="nh-getapp-stage">
        {/* Back-to-back phone frames */}
        <div className="nh-getapp-phones" data-active={variant}>
          <div className="nh-gphone nh-gphone-customer">
            <span className="nh-gphone-island"></span>
            <img
              src={customerAppImg}
              srcSet={CUSTOMER_SRCSET}
              sizes={PHONE_SIZES}
              alt="The Prolper customer app"
              width="853"
              height="1844"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="nh-gphone nh-gphone-pro">
            <span className="nh-gphone-island"></span>
            <img
              src={businessAppImg}
              srcSet={PRO_SRCSET}
              sizes={PHONE_SIZES}
              alt="The Prolper Pro app"
              width="1408"
              height="3054"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="nh-getapp-appicon" key={variant + "-icon"}>
            <img
              src={v.icon}
              srcSet={v.iconSrcSet}
              sizes="(min-width: 861px) 116px, 92px"
              alt={v.iconAlt}
              width="384"
              height="384"
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>

        {/* Content — swaps with the switch */}
        <div className="nh-getapp-panel" key={variant}>
          <span className="nh-getapp-badge">
            <i className={`bi ${v.badgeIcon}`}></i> {v.label}
          </span>
          <h3 className="nh-getapp-panel-title">{v.title}</h3>
          <p className="nh-getapp-panel-lead">{v.lead}</p>

          <ul className="nh-getapp-perks">
            {v.perks.map((p) => (
              <li key={p.text}><i className={`bi ${p.icon}`}></i> {p.text}</li>
            ))}
          </ul>

          <div className="nh-getapp-download">
            <div className="nh-getapp-qr">
              {qrUrl ? (
                <img src={qrUrl} alt={`Scan to download the ${v.label} app`} width="240" height="240" loading="lazy" />
              ) : (
                <div className="nh-getapp-qr-ph"><i className="bi bi-qr-code"></i></div>
              )}
              <span>Scan to<br />download</span>
            </div>

            <div className="nh-getapp-stores">
              <a href={appLinks[v.ios]} className="nh-getapp-store" target="_blank" rel="noopener noreferrer" onClick={() => trackStoreOpened("ios", "get_app_section", variant === "customer" ? "customer" : "provider")}>
                <i className="bi bi-apple"></i>
                <div><small>Download on the</small><strong>App Store</strong></div>
              </a>
              <a href={appLinks[v.android]} className="nh-getapp-store" target="_blank" rel="noopener noreferrer" onClick={() => trackStoreOpened("android", "get_app_section", variant === "customer" ? "customer" : "provider")}>
                <i className="bi bi-google-play"></i>
                <div><small>GET IT ON</small><strong>Google Play</strong></div>
              </a>
              {v.learnMore && (
                <Link to={v.learnMore} className="nh-getapp-learn">Learn more <i className="bi bi-arrow-right"></i></Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default GetAppSection;
