/* Lightweight GA4 event helpers.
   gtag.js is loaded once in index.html (property G-4D189SVESC); these just
   push named events onto it. Every call is guarded so it's a no-op during
   prerender/SSR and if gtag is blocked or hasn't loaded yet — tracking must
   never break a click. */

function track(event, params) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", event, {
    page_location: window.location.href,
    ...params,
  });
}

/* Fire when a user clicks an App Store / Google Play download button.
   store: "ios" | "android"
   buttonLocation: which button on the page (e.g. "footer", "get_app_section").
   userType (optional): "customer" | "provider" — which app they're grabbing. */
export function trackAppDownloadClick(store, buttonLocation, userType) {
  track("app_download_click", {
    store,
    button_location: buttonLocation,
    ...(userType ? { user_type: userType } : {}),
  });
}

/* Fire when a user clicks a signup / "Get Started" CTA.
   userType: "customer" | "provider" */
export function trackSignupClick(userType, buttonLocation) {
  track("signup_click", {
    user_type: userType,
    button_location: buttonLocation,
  });
}

/* ── Web-booking funnel ──────────────────────────────────────────────────────
   The marketing-site booking flow (service → address → when → details →
   contact/OTP → review → confirmed). Each step fires a discrete, richly-
   parameterized event so GA4 can render the full conversion funnel and show
   exactly where visitors drop off. Names mirror the app's Analytics events
   (booking_started, otp_verified, …) so cross-surface funnels line up. */

/* Fired once when the booking flow first mounts.
   source: where the flow was entered — "hero" | "service_landing" | "explore" | "direct".
   embedded: true when rendered as an inline card vs a full page. */
export function trackBookingStarted(source, embedded) {
  track("booking_started", { source: source || "direct", embedded: !!embedded });
}

/* Fired each time a funnel step becomes visible — the core drop-off signal.
   step: "service" | "address" | "when" | "details" | "contact" | "review"
   stepIndex: 0-based position, so steps stay ordered in reports. */
export function trackBookingStep(step, stepIndex) {
  track("booking_step_viewed", { step, step_index: stepIndex });
}

/* Fired when a service is chosen on the picker step. */
export function trackBookingServiceSelected(serviceId, serviceName) {
  track("booking_service_selected", {
    service_id: serviceId,
    service_name: serviceName || serviceId,
  });
}

/* Fired when the address step is completed.
   entryMethod: "autocomplete" (Places) | "manual" (typed fallback). */
export function trackBookingAddressEntered(entryMethod, city) {
  track("booking_address_entered", {
    entry_method: entryMethod,
    ...(city ? { city } : {}),
  });
}

/* Fired when the details step is completed. */
export function trackBookingDetailsEntered({ photoCount = 0, descriptionLength = 0 } = {}) {
  track("booking_details_entered", {
    has_photos: photoCount > 0,
    photo_count: photoCount,
    description_length: descriptionLength,
  });
}

/* OTP sub-funnel. countryCode e.g. "+1". */
export function trackBookingOtpRequested(countryCode) {
  track("booking_otp_requested", { country_code: countryCode || "" });
}
export function trackBookingOtpSent() {
  track("booking_otp_sent");
}
export function trackBookingOtpSendFailed(errorCode) {
  track("booking_otp_send_failed", { error_code: errorCode || "unknown" });
}
export function trackBookingOtpVerified() {
  track("booking_otp_verified");
}
export function trackBookingOtpVerifyFailed(errorCode) {
  track("booking_otp_verify_failed", { error_code: errorCode || "mismatch" });
}

/* Fired when the final booking submit is attempted. */
export function trackBookingSubmitted(serviceName) {
  track("booking_submitted", { service_name: serviceName || "" });
}

/* The conversion — fired when processWebBooking succeeds. */
export function trackBookingConfirmed({ serviceName, city, hasPhotos = false } = {}) {
  track("booking_confirmed", {
    service_name: serviceName || "",
    ...(city ? { city } : {}),
    has_photos: hasPhotos,
  });
}

/* Fired when the final submit fails. */
export function trackBookingFailed(errorCode) {
  track("booking_failed", { error_code: errorCode || "unknown" });
}

/* ── Discovery ──────────────────────────────────────────────────────────────
   Search + category engagement on the explore/landing surfaces. */
export function trackServiceSearch(query, resultsCount) {
  track("service_search", {
    query: (query || "").slice(0, 100),
    results_count: resultsCount ?? 0,
  });
}
export function trackServiceCategoryViewed(serviceId, buttonLocation) {
  track("service_category_viewed", {
    service_id: serviceId,
    button_location: buttonLocation,
  });
}

/* Fired when a nav link is clicked, so top-of-funnel routing is measurable. */
export function trackNavClick(label, buttonLocation) {
  track("nav_click", { label, button_location: buttonLocation });
}

/* Fired when an FAQ item is expanded. */
export function trackFaqOpened(question, buttonLocation) {
  track("faq_opened", {
    question: (question || "").slice(0, 120),
    ...(buttonLocation ? { button_location: buttonLocation } : {}),
  });
}

/* ── Chat helper ──────────────────────────────────────────────
   The two numbers that decide whether this widget earns its keep:
   how many people open it, and how many of them click through to a
   booking afterwards. chat_failed separates "nobody asked" from
   "the AI backend is down", which otherwise look identical. */
export function trackChatOpened(path) {
  track("chat_opened", { page_path: path });
}
export function trackChatMessageSent(path) {
  track("chat_message_sent", { page_path: path });
}
export function trackChatLinkClicked(target) {
  track("chat_link_clicked", { link_target: target });
}
export function trackChatFailed(reason) {
  track("chat_failed", { reason: (reason || "unknown").toString().slice(0, 80) });
}
/* Which tier answered: "faq" = the local engine handled it after the AI call
   failed, "none" = we fell through to the contact form. A rising "none" is the
   signal that the FAQ set needs another entry. */
export function trackChatAnsweredLocally(source) {
  track("chat_answered_locally", { source });
}
