/* GA4 event helpers for the marketing site.

   gtag.js is loaded once in index.html (property G-4D189SVESC); everything here
   just pushes named events onto it. Every call is guarded so it's a no-op during
   prerender/SSR and if gtag is blocked or hasn't loaded yet — tracking must
   never break a click.

   NAMING — the rule, and it has no exceptions:

     <who>_<object>_<past tense verb>

   `who` is which SIDE OF THE MARKETPLACE the action belongs to — not whether we
   know who the person is. Almost everyone on this site is anonymous, including
   most of the booking funnel, so identity can't be the test: it would split one
   funnel across two prefixes at the point of OTP.

     customer_  demand side — someone looking for work to be done. Searching and
                browsing count: nobody reads the services catalogue in order to
                become a provider.
     pro_       supply side — someone offering to do work. Equally anonymous;
                the button they pressed is what declares the side.
     site_      the action doesn't say which side. Nav, FAQs and chat are used
                by both, so claiming either would be a guess dressed as data.

   Identity is carried by `user_id`, which is set or it isn't. That's a separate
   question from the prefix, and conflating the two is how you end up arguing
   about whether a searcher is "really" a customer.

   The surface travels as a parameter, so the same name serves web and app and
   the two can still be told apart. Never a gesture word (_tapped, _click) — those
   describe the finger, not the business, and they start lying the moment the
   same action becomes a deep link.

   The names below are shared with prolper_customer_app and prolper_business_app.
   Changing one here without changing it there splits the funnel silently. */

/* ── Event names ────────────────────────────────────────────────────────────
   The single source of truth. Nothing below this block should contain a bare
   event-name string. */
export const EV = {
  // Customer · identity
  CUSTOMER_STORE_OPENED:         "customer_store_opened",
  CUSTOMER_PHONE_CODE_REQUESTED: "customer_phone_code_requested",
  CUSTOMER_PHONE_CODE_UNDELIVERED: "customer_phone_code_undelivered",
  CUSTOMER_PHONE_VERIFIED:       "customer_phone_verified",
  CUSTOMER_PHONE_CODE_REJECTED:  "customer_phone_code_rejected",

  // Customer · discovery
  CUSTOMER_SERVICE_SEARCHED:     "customer_service_searched",
  CUSTOMER_CATEGORY_OPENED:      "customer_category_opened",
  CUSTOMER_UNSERVED_CITY_ENTERED: "customer_unserved_city_entered",
  CUSTOMER_ADDRESS_UNMATCHED:     "customer_address_unmatched",
  CUSTOMER_SERVICE_VIEWED:       "customer_service_viewed",

  // Customer · booking funnel
  CUSTOMER_BOOKING_STARTED:         "customer_booking_started",
  CUSTOMER_BOOKING_STEP_VIEWED:     "customer_booking_step_viewed",
  CUSTOMER_BOOKING_SERVICE_CHOSEN:  "customer_booking_service_chosen",
  CUSTOMER_BOOKING_ADDRESS_ENTERED: "customer_booking_address_entered",
  CUSTOMER_BOOKING_DATE_CHOSEN:     "customer_booking_date_chosen",
  CUSTOMER_BOOKING_TIME_CHOSEN:     "customer_booking_time_chosen",
  CUSTOMER_PHOTO_UPLOAD_FAILED:     "customer_photo_upload_failed",
  CUSTOMER_BOOKING_DETAILS_ENTERED: "customer_booking_details_entered",
  CUSTOMER_BOOKING_SUBMITTED:       "customer_booking_submitted",
  CUSTOMER_BOOKING_CREATED:         "customer_booking_created",
  CUSTOMER_BOOKING_FAILED:          "customer_booking_failed",

  // Provider · acquisition (the site is the only surface that sees these)
  PRO_STORE_OPENED:         "pro_store_opened",
  PRO_LANDING_OPENED:       "pro_landing_opened",

  // Visitor · not identified yet
  SITE_NAV_OPENED:            "site_nav_opened",
  SITE_HELP_OPENED:           "site_help_opened",
  SITE_HELP_BOT_OPENED:            "site_help_bot_opened",
  SITE_HELP_BOT_MESSAGE_SENT:      "site_help_bot_message_sent",
  SITE_HELP_BOT_LINK_OPENED:       "site_help_bot_link_opened",
  SITE_HELP_BOT_ANSWERED_FROM_FAQ: "site_help_bot_answered_from_faq",
  SITE_HELP_BOT_FAILED:            "site_help_bot_failed",
};

const SURFACE = "web";

/* ── Meta Pixel ─────────────────────────────────────────────────────────────
   The Pixel is driven from the same track() call as GA4, off the table below,
   rather than from its own sprinkling of fbq() calls. One mapping in one place
   is the only way the two stay honest about each other: an event that stops
   firing stops firing on both, and nobody has to remember there was a second
   system to update.

   Only the events Meta can act on are mapped. Diagnostics — undelivered codes,
   failed uploads, chat errors — have no business in an ad platform.

   customer_booking_created is Schedule, NOT Purchase. At that moment no price
   exists: the provider quotes afterwards. A Purchase with no value, or a zero,
   trains Meta's bidding on a number that isn't real. Actual revenue should
   reach Meta server-side through the Conversions API when a job completes and
   the amount finally exists. */
const META_MAP = {
  customer_service_viewed:  { name: "ViewContent",      pick: (p) => ({ content_ids: [p.service_id], content_type: "product" }) },
  customer_service_searched:{ name: "Search",           pick: () => ({}) },
  customer_booking_started: { name: "InitiateCheckout", pick: (p) => ({ content_category: p.source }) },
  customer_booking_created: { name: "Schedule",         pick: (p) => ({ content_name: p.service_name }) },
  customer_category_opened: { name: "ViewCategory",     custom: true, pick: (p) => ({ content_category: p.service_id }) },
  pro_landing_opened:       { name: "ProLandingView",   custom: true, pick: (p) => ({ content_category: p.button_location }) },
};

/* Meta's Search event normally carries search_string. Ours deliberately doesn't
   — the same reason it never reaches GA4. Meta optimises on the event either
   way; it just can't build keyword audiences, which is a fair trade for not
   shipping whatever someone typed into a box. */
function metaTrack(event, params) {
  const m = META_MAP[event];
  if (!m || typeof window.fbq !== "function") return;
  try {
    // A shared event id per hit, so a future Conversions API call describing the
    // same action deduplicates against this one instead of double-counting it.
    const eventID =
      (window.crypto?.randomUUID?.() ??
        `${Date.now()}-${Math.random().toString(36).slice(2)}`);
    window.fbq(m.custom ? "trackCustom" : "track", m.name, m.pick(params), { eventID });
  } catch { /* an ad blocker mid-flight must never break the page */ }
}

/* GA4 coerces JS booleans to the strings "true"/"false", while both apps send
   1/0 for the same flags. Everything crossing surfaces goes through here so the
   two don't land as incompatible types and become un-aggregatable. */
const flag = (v) => (v ? 1 : 0);

function track(event, params) {
  if (typeof window === "undefined") return;
  const full = { surface: SURFACE, page_location: window.location.href, ...params };
  if (typeof window.gtag === "function") window.gtag("event", event, full);
  metaTrack(event, full);
}

/* ── Identity ───────────────────────────────────────────────────────────────
   Call once a Firebase uid exists — after booking OTP verification, which is
   the only point on the site where a visitor becomes a known account. Without
   this the web half of a discover-on-web / book-in-app journey can never be
   stitched to the app half. */
export function setAnalyticsUser(uid) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  if (!uid) return;
  window.gtag("set", { user_id: uid });
}

export function clearAnalyticsUser() {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("set", { user_id: null });
}

/* ── Acquisition ────────────────────────────────────────────────────────────
   Both of these split by actor at the call site rather than carrying a
   user_type parameter, so customer and provider acquisition are two separate
   rows in the Events report instead of one number nobody can safely read. */

/* Deliberately NOT called "download_started" — a click on a store button tells
   us someone left for the App Store, nothing more. Real install counts live in
   App Store Connect and Play Console; naming this after a download would put a
   flattering, unverifiable number in the same report as the true ones.

   store: "ios" | "android"
   buttonLocation: which button on the page, e.g. "footer", "get_app_section"
   userType: "customer" | "provider"
   source (optional): how they arrived, for the /app redirect page — "qr" when
     the QR code brought them, so a desktop visitor scanning to their phone is
     distinguishable from someone who typed the URL. A store-button click on the
     page itself has no source; the button_location already says where it was. */
export function trackStoreOpened(store, buttonLocation, userType, source) {
  track(userType === "provider" ? EV.PRO_STORE_OPENED : EV.CUSTOMER_STORE_OPENED, {
    store,
    button_location: buttonLocation,
    ...(source ? { source } : {}),
  });
}

/* Both "Become a Pro" buttons are internal links to /become-a-provider, which is
   a marketing page with no form on it — its own call to action is the store
   buttons. So this is interest, not signup: nobody can create an account from
   the website at all, on either side. The provider funnel is
   pro_landing_opened -> pro_store_opened -> install -> account created in the app.

   There is deliberately no customer equivalent. The earlier version of this
   helper chose between a customer and a provider event by argument, but every
   call site passed "provider" — so customer_signup_started existed as a name
   that could never fire. */
export function trackProLandingOpened(buttonLocation) {
  track(EV.PRO_LANDING_OPENED, { button_location: buttonLocation });
}

/* ── Web booking funnel ─────────────────────────────────────────────────────
   service → address → when → details → contact → review. Two kinds of event
   here and they are not the same thing: STEP_VIEWED is arrival at a step and
   fires for all six, giving the drop-off curve; the named *_entered events fire
   on completion and exist only where they carry a parameter arrival can't
   (which service, how the address was entered, whether photos were attached). */

/* source: "hero" | "service_landing" | "explore" | "direct"
   embedded: rendered as an inline card rather than a full page */
export function trackBookingStarted(source, embedded) {
  track(EV.CUSTOMER_BOOKING_STARTED, {
    source: source || "direct",
    embedded: flag(embedded),
  });
}

/* step: "service" | "when" | "details" | "contact" | "review"
   stepIndex: position in the CANONICAL step list, not the rendered one. The
     embedded card drops the service picker when the host page already fixed the
     service, so the flow is 4 steps there and 5 on /book. Indexing off what's
     rendered would give "when" index 0 in one variant and 1 in the other, and
     any funnel built on it would silently mix the two.
   stepCount: 4 or 5 — which variant this was, so they can be compared or split. */
export function trackBookingStepViewed(step, stepIndex, stepCount) {
  track(EV.CUSTOMER_BOOKING_STEP_VIEWED, {
    step,
    step_index: stepIndex,
    step_count: stepCount,
  });
}

export function trackBookingServiceChosen(serviceId, serviceName) {
  track(EV.CUSTOMER_BOOKING_SERVICE_CHOSEN, {
    service_id: serviceId,
    service_name: serviceName || serviceId,
  });
}

/* Date and slot are the two fields inside the "when" step, and until now the
   website recorded neither — the app has had both since launch, so the same
   booking funnel was measured differently on each surface. */
export function trackBookingDateChosen(daysAhead) {
  track(EV.CUSTOMER_BOOKING_DATE_CHOSEN, { days_ahead: daysAhead });
}

/* slot: the time window's id, e.g. "9 AM - 1 PM" */
export function trackBookingTimeChosen(slot) {
  track(EV.CUSTOMER_BOOKING_TIME_CHOSEN, { slot });
}

/* Photo upload failed and the booking went ahead without the pictures. This is
   silent to the customer by design — better a booking with no photos than no
   booking — which is exactly why it needs an event: nobody would ever report it. */
export function trackPhotoUploadFailed(errorCode, photoCount) {
  track(EV.CUSTOMER_PHOTO_UPLOAD_FAILED, {
    error_code: errorCode || "unknown",
    photo_count: photoCount ?? 0,
  });
}

/* entryMethod: "autocomplete" (Places) | "manual" (typed fallback) */
export function trackBookingAddressEntered(entryMethod, city) {
  track(EV.CUSTOMER_BOOKING_ADDRESS_ENTERED, {
    entry_method: entryMethod,
    ...(city ? { city } : {}),
  });
}

export function trackBookingDetailsEntered({ photoCount = 0, descriptionLength = 0 } = {}) {
  track(EV.CUSTOMER_BOOKING_DETAILS_ENTERED, {
    has_photos: flag(photoCount > 0),
    photo_count: photoCount,
    description_length: descriptionLength,
  });
}

/* Phone verification. Shared names with both apps — this is the same act
   wherever it happens, so it is deliberately not called "booking_otp_*".
   countryCode e.g. "+1". */
export function trackPhoneCodeRequested(countryCode, isResend) {
  track(EV.CUSTOMER_PHONE_CODE_REQUESTED, {
    country_code: countryCode || "",
    // A resend is a person stuck, not a person starting. Folding both into one
    // undifferentiated count hides every OTP loop on the site.
    is_resend: isResend ? 1 : 0,
  });
}

/* We couldn't deliver the code — our problem: bad number, carrier, quota.
   Named "undelivered" rather than "send_failed" so it can't be mistaken for the
   rejection below. The two have opposite causes and opposite fixes, and a pair
   of names one word apart is exactly how that mistake gets made. */
export function trackPhoneCodeUndelivered(errorCode) {
  track(EV.CUSTOMER_PHONE_CODE_UNDELIVERED, { error_code: errorCode || "unknown" });
}

export function trackPhoneVerified() {
  track(EV.CUSTOMER_PHONE_VERIFIED, { auto: 0 });
}

/* They typed the wrong code, or it expired — their problem, not ours. */
export function trackPhoneCodeRejected(errorCode) {
  track(EV.CUSTOMER_PHONE_CODE_REJECTED, { error_code: errorCode || "mismatch" });
}

/* Submit pressed. Not yet a booking. */
export function trackBookingSubmitted(serviceName) {
  track(EV.CUSTOMER_BOOKING_SUBMITTED, { service_name: serviceName || "" });
}

/* The conversion — processWebBooking succeeded and the booking exists. */
export function trackBookingCreated({ serviceName, city, hasPhotos = false } = {}) {
  track(EV.CUSTOMER_BOOKING_CREATED, {
    service_name: serviceName || "",
    ...(city ? { city } : {}),
    has_photos: flag(hasPhotos),
  });
}

export function trackBookingFailed(errorCode) {
  track(EV.CUSTOMER_BOOKING_FAILED, { error_code: errorCode || "unknown" });
}

/* ── Discovery ──────────────────────────────────────────────────────────────
   Search and category engagement on the explore / landing surfaces. */

/* Deliberately does NOT send the typed query. People put addresses, postcodes
   and phone numbers into search boxes, and Google's terms prohibit personal
   information reaching a GA4 property — the remedy for which is losing the
   property. What we actually need from search is whether it found anything. */
export function trackServiceSearched(resultsCount) {
  const n = resultsCount ?? 0;
  track(EV.CUSTOMER_SERVICE_SEARCHED, {
    results_count: n,
    has_results: flag(n > 0),
  });
}

export function trackCategoryOpened(serviceId, buttonLocation) {
  track(EV.CUSTOMER_CATEGORY_OPENED, {
    service_id: serviceId,
    button_location: buttonLocation,
  });
}

/* Someone gave us an address in a city we don't serve and got the "Coming soon"
   panel. This is the only record anywhere of demand outside the service area —
   without it, every would-be customer in Barrie or Guelph leaves no trace, and
   the question "where should we open next?" has no data behind it at all.

   entryMethod: "autocomplete" | "manual" — the same distinction the served
   case carries, because a typed city we failed to match is a different problem
   from a real address in a real city we simply don't cover yet. */
export function trackUnservedCityEntered(city, entryMethod) {
  track(EV.CUSTOMER_UNSERVED_CITY_ENTERED, {
    city: city || "unknown",
    entry_method: entryMethod,
  });
}

/* The typed-address fallback couldn't find a served city in what they wrote, so
   they were shown an explanation instead of a dead form. Only reachable when
   Places autocomplete is blocked, so this doubles as the signal for how often
   that fallback strands people — the same "nobody asked" vs "it's broken"
   distinction site_chat_failed exists to make. No city and no address here: we
   don't know the first and must never send the second. */
export function trackAddressUnmatched() {
  track(EV.CUSTOMER_ADDRESS_UNMATCHED, { entry_method: "manual" });
}

/* One specific service looked at, as opposed to a category browsed. This is
   what Meta's ViewContent maps to once the Pixel goes on. */
export function trackServiceViewed(serviceId, source) {
  track(EV.CUSTOMER_SERVICE_VIEWED, {
    service_id: serviceId,
    ...(source ? { source } : {}),
  });
}

/* ── Site chrome ────────────────────────────────────────────────────────────
   Anonymous visitor behaviour — we don't know yet whether this is a customer
   or a provider, and pretending otherwise would put guesses in the funnel. */
export function trackNavOpened(label, buttonLocation) {
  track(EV.SITE_NAV_OPENED, { label, button_location: buttonLocation });
}

export function trackHelpOpened(question, buttonLocation) {
  track(EV.SITE_HELP_OPENED, {
    question: (question || "").slice(0, 120),
    ...(buttonLocation ? { button_location: buttonLocation } : {}),
  });
}

/* ── Help bot ───────────────────────────────────────────────────────────────
   Named help_bot, not chat, because "chat" means something different in the
   customer app: messaging a real provider about a real job. One word covering
   both a bot widget and human-to-human messaging is precisely the collision
   this taxonomy exists to prevent — so here the bot is always help_bot and chat
   is always a person.

   The two numbers that decide whether this widget earns its keep: how many
   people open it, and how many click through to a booking afterwards.
   site_help_bot_failed separates "nobody asked" from "the AI backend is down",
   which otherwise look identical. */
export function trackHelpBotOpened(path) {
  track(EV.SITE_HELP_BOT_OPENED, { page_path: path });
}

export function trackHelpBotMessageSent(path) {
  track(EV.SITE_HELP_BOT_MESSAGE_SENT, { page_path: path });
}

export function trackHelpBotLinkOpened(target) {
  track(EV.SITE_HELP_BOT_LINK_OPENED, { link_target: target });
}

export function trackHelpBotFailed(reason) {
  track(EV.SITE_HELP_BOT_FAILED, { reason: (reason || "unknown").toString().slice(0, 80) });
}

/* Which tier answered: "faq" = the local engine handled it after the AI call
   failed, "none" = we fell through to the contact form. Nothing is "offline"
   here — the earlier name said so and was wrong. A rising "none" is the
   signal that the FAQ set needs another entry. */
export function trackHelpBotAnsweredFromFaq(source) {
  track(EV.SITE_HELP_BOT_ANSWERED_FROM_FAQ, { source });
}
