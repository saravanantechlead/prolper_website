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
