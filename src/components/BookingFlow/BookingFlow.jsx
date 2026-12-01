import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { SERVICE_CONTENT, ALL_SERVICE_IDS } from "../../data/services";
import { useServiceStatus } from "../../hooks/useServiceManifest";
import useAppLinks from "../../hooks/useAppLinks";
import useGoogleMaps from "../../hooks/useGoogleMaps";
import useQrLinks from "../../hooks/useQrLinks";
import Seo from "../Seo/Seo";
import { CITIES, CITY_SLUGS, CITY_BY_NAME, SERVICE_AREA_BOUNDS, SERVICE_AREA_CENTER, SERVICE_AREA_LABEL } from "../../data/cities";
import "../../pages/Book/Book.css";
import "./BookingFlow.css";

/* ──────────────────────────────────────────────────────────
   PERF: the Firebase SDK is ~590 KB, and this component is imported eagerly by
   ServiceLanding — a pre-rendered route — so a static import here put the whole
   SDK on the critical path of every page on the site, where Vite modulepreloaded
   it alongside the LCP image.

   Nothing here needs Firebase until the visitor actually interacts: picking a
   city, requesting an OTP, or submitting. Every call site below is already
   async and already has a non-Firebase fallback, so awaiting the import costs a
   tick at interaction time and saves 110 KB on first paint for everyone.
   ────────────────────────────────────────────────────────── */
const fb = () => import("../../firebase");
import {
  trackBookingStarted, trackBookingStepViewed, trackBookingServiceChosen,
  trackPhoneCodeRequested, trackPhoneCodeUndelivered,
  trackPhoneVerified, trackPhoneCodeRejected,
  trackBookingAddressEntered, trackBookingDetailsEntered, trackUnservedCityEntered,
  trackAddressUnmatched, trackBookingDateChosen, trackBookingTimeChosen,
  trackPhotoUploadFailed,
  trackBookingSubmitted, trackBookingCreated, trackBookingFailed,
  trackStoreOpened, setAnalyticsUser,
} from "../../analytics";

// Served cities are read at runtime from the `provinces` collection (the same
// source the apps + web-booking backend use), so enabling a city there opens
// web booking with no redeploy.
//
// The fallback used until that read lands (or if it fails) is the cities in
// cities.js, which `npm run check:cities` verifies against the same Firestore
// doc at build time. So the fallback can lag a newly-enabled city by one
// deploy, but it can never open the gate on a city we don't actually serve.
const FALLBACK_CITIES = new Map(
  CITY_SLUGS.map((slug) => [CITIES[slug].name.toLowerCase(), CITIES[slug].name]),
);

/**
 * Load the served cities from Firestore `provinces` as lowercased name ->
 * display name. A city counts when its province doc has status "enable" and
 * the city entry has status "enabled". Mirrors loadEnabledCities() in the
 * functions backend.
 *
 * Keyed by lowercase because Firestore, Google Places and free text all differ
 * in casing; the value preserves the official spelling ("Whitchurch-Stouffville")
 * so we never show a mangled title-cased version back to the customer.
 */
async function loadEnabledCities() {
  try {
    const { db, collection, getDocs, query, where } = await (await fb()).firestoreApi();
    const snap = await getDocs(
      query(collection(db, "provinces"), where("status", "==", "enable")),
    );
    const map = new Map();
    snap.forEach((d) => {
      (d.data().cities || []).forEach((c) => {
        if (c && c.status === "enabled" && c.name) {
          const name = String(c.name).trim();
          map.set(name.toLowerCase(), name);
        }
      });
    });
    return map.size ? map : FALLBACK_CITIES;
  } catch {
    return FALLBACK_CITIES;
  }
}

/**
 * Fallback geoPoint for a served city, used when Places autocomplete is
 * unavailable so the booking still carries a valid serviceGeoPoint (the
 * backend requires one). Resolves the city's own centre — sending every city
 * Mississauga's coordinates would fan a Brock job out to pros 100km away.
 * Cities enabled in Firestore but not yet in cities.js fall back to the area
 * centre, which is wrong-but-bounded rather than confidently wrong.
 */
function cityCenter(name) {
  return CITY_BY_NAME.get((name || "").trim().toLowerCase())?.center ?? SERVICE_AREA_CENTER;
}

/** Escape a city name for use inside a RegExp (e.g. "Guelph/Eramosa"). */
const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Selectable phone country codes, keyed off the Firebase environment (project).
// PROD (prolper-apps) is Canada-only — our only market. Every other environment
// (dev/testing) also allows India so testers can verify with an Indian number.
//
// Prod stays Canada-only until all three of these agree, or a +91 booking is
// accepted here and then stranded:
//   1. Auth > Settings > SMS region policy allows IN
//   2. Firestore config/app_settings -> customer_app.phone_auth.allowed_countries
//      includes "IN" (the app reads this; without it the customer can't sign in
//      to claim the booking and it sits in pending_web_bookings forever)
//   3. this list
const IS_PROD_ENV = import.meta.env.VITE_FIREBASE_PROJECT_ID === "prolper-apps";
const PHONE_COUNTRIES = IS_PROD_ENV
  ? [{ code: "+1", label: "Canada", flag: "🇨🇦" }]
  : [
      { code: "+1", label: "Canada", flag: "🇨🇦" },
      { code: "+91", label: "India", flag: "🇮🇳" },
    ];

/*
 * Reusable web booking flow.
 * OTP is real Firebase Phone Auth; Confirm calls the processWebBooking callable,
 * which stages the request in pending_web_bookings (promoted to a live job when
 * the customer signs in on the app with the same verified number).
 *
 * Props:
 *   variant           "page" (full-page, own header + summary rail) |
 *                     "card" (compact, embeds inside another page e.g. a
 *                             service page's sticky "Book Job" card)
 *   initialServiceId  pre-select a service. In "card" variant this also hides
 *                     the service-picker step and starts at the address step.
 *   accent            optional accent colour override.
 */

// Matches the app exactly: two scheduled windows only (no "Now", no Evening).
const TIME_SLOTS = [
  { id: "9 AM - 1 PM", label: "Morning", sub: "9 AM – 1 PM", icon: "bi-sunrise" },
  { id: "1 PM - 5 PM", label: "Afternoon", sub: "1 PM – 5 PM", icon: "bi-sun" },
];

// The app allows booking today → today + 30 days.
const MAX_ADVANCE_DAYS = 30;

// Morning (9 AM–1 PM) is unavailable on *tomorrow* once it's already past noon
// today — identical rule to the customer app's _isSlotBlockedByDate().
function isMorningBlocked(dateStr) {
  if (!dateStr) return false;
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const picked = new Date(`${dateStr}T00:00:00`);
  return picked.getTime() === tomorrow.getTime() && now.getHours() >= 12;
}

const DETAIL_HINTS = {
  handyman: "wall mounting, door installation, furniture assembly",
  painting: "a room repaint, wall touch-ups, exterior painting",
  cleaning: "deep clean, move-out clean, carpet or window cleaning",
  "car-detailing": "interior clean, exterior wash, wax & polish",
  "pet-care": "grooming, dog walking, pet sitting",
  "cpa-services": "tax filing, bookkeeping, financial planning",
  tutor: "subject, grade level, and goals",
  "fitness-coach": "weight loss, strength training, meal plan",
};

const STEP_META = [
  { key: "service", label: "Service", icon: "bi-grid-3x3-gap-fill" },
  { key: "when", label: "Location & time", icon: "bi-geo-alt-fill" }, // address + date/time
  { key: "details", label: "Details", icon: "bi-card-text" },
  { key: "contact", label: "Your info", icon: "bi-person-fill" },     // name + mobile + OTP
  { key: "review", label: "Review", icon: "bi-check2-circle" },
];

export default function BookingFlow({ initialServiceId, variant = "page", accent: accentProp }) {
  const navigate = useNavigate();
  const appLinks = useAppLinks();
  const { isEnabled } = useServiceStatus();

  /* A disabled service must not pre-fill the flow. ServiceLanding already
     swaps the card out for "coming soon", but /book/:id is reachable directly
     — from an old link or a search result — so the guard belongs here too.
     Falling back to "" drops the customer on the picker instead of a dead end. */
  const validInitial =
    initialServiceId && SERVICE_CONTENT[initialServiceId] && isEnabled(initialServiceId)
      ? initialServiceId
      : "";
  const isCard = variant === "card";
  const StepHeading = isCard ? "h2" : "h1";
  // In the embedded card the service is fixed by the host page — drop the picker.
  const hideServiceStep = isCard && !!validInitial;
  const steps = useMemo(
    () => (hideServiceStep ? STEP_META.filter((s) => s.key !== "service") : STEP_META),
    [hideServiceStep]
  );

  const [step, setStep] = useState(0);
  // Served cities, loaded once from Firestore `provinces` (single source of truth).
  const [enabledCities, setEnabledCities] = useState(FALLBACK_CITIES);
  useEffect(() => {
    let alive = true;
    loadEnabledCities().then((m) => { if (alive) setEnabledCities(m); });
    return () => { alive = false; };
  }, []);
  const cityServed = (c) => enabledCities.has((c || "").trim().toLowerCase());
  const [form, setForm] = useState({
    serviceId: validInitial,
    serviceQuery: "",
    address: "",
    city: "",
    province: "",
    postalCode: "",
    lat: null,
    lng: null,
    date: "",
    timeSlot: "",
    details: "",
    photos: [],
    name: "",
    countryCode: "+1",
    phone: "",
    otp: ["", "", "", "", "", ""],
  });
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  // Firebase Phone Auth handles: the invisible reCAPTCHA verifier and the
  // confirmationResult returned by signInWithPhoneNumber (used to confirm the code).
  const recaptchaRef = useRef(null);
  const confirmationRef = useRef(null);
  const e164 = () => `${form.countryCode}${form.phone.replace(/\D/g, "")}`;

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  // Full-page flow scrolls to top on each step; the embedded card stays put.
  useEffect(() => {
    if (!isCard && typeof window !== "undefined") window.scrollTo(0, 0);
  }, [step, done, isCard]);
  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const svc = form.serviceId ? SERVICE_CONTENT[form.serviceId] : null;
  const accent = accentProp || svc?.accent || "var(--brand)";
  const slot = TIME_SLOTS.find((t) => t.id === form.timeSlot);

  /* Only bookable services are offered here. A disabled one still has a page
     and a card on /services, where it reads "coming soon" — but this picker
     starts a real request, so listing it would produce a booking no pro can
     accept. The manifest is the authority; see useServiceStatus. */
  const filteredServices = useMemo(() => {
    const q = form.serviceQuery.trim().toLowerCase();
    return ALL_SERVICE_IDS
      .filter((id) => isEnabled(id))
      .map((id) => SERVICE_CONTENT[id])
      .filter((s) => s && (!q || s.title.toLowerCase().includes(q)));
  }, [form.serviceQuery, isEnabled]);

  const detailPlaceholder = svc && DETAIL_HINTS[svc.id]
    ? `e.g. ${DETAIL_HINTS[svc.id]}…`
    : "Describe the work you need done…";

  const phoneOk = form.phone.replace(/\D/g, "").length >= 10;

  const stepKey = steps[step].key;

  // Analytics — fire booking_started once on mount, then a booking_step_viewed
  // each time a funnel step becomes visible (the core drop-off signal).
  useEffect(() => {
    trackBookingStarted(validInitial ? "service_landing" : "direct", isCard);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    // Canonical index, not `step` — see the note in analytics.js. `step` is the
    // position in the rendered array, which shifts by one when the service
    // picker is dropped.
    if (!done) {
      trackBookingStepViewed(
        stepKey,
        STEP_META.findIndex((s) => s.key === stepKey),
        steps.length,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const addressReady = !!form.address && cityServed(form.city);
  const contactReady = form.name.trim().length > 1 && phoneOk; // name + valid number
  const canContinue = () => {
    switch (stepKey) {
      case "service": return !!form.serviceId;
      case "when":
        return !!form.address && cityServed(form.city)
          && !!form.date && !!form.timeSlot
          && !(form.timeSlot === "9 AM - 1 PM" && isMorningBlocked(form.date));
      case "details": return form.details.trim().length > 2; // text required; photos optional
      case "contact": return contactReady && otpSent && otpVerified; // must verify to proceed
      default: return true;
    }
  };

  // Steps that report their own completion do it once. step_viewed already
  // covers arrival at every step, so these exist only where they carry a
  // parameter arrival can't give us — here, photo count and description length.
  const detailsReported = useRef(false);
  const goNext = () => {
    setError("");
    if (stepKey === "details" && !detailsReported.current) {
      detailsReported.current = true;
      trackBookingDetailsEntered({
        photoCount: form.photos.length,
        descriptionLength: form.details.trim().length,
      });
    }
    setStep((s) => Math.min(s + 1, steps.length - 1));
  };
  const goBack = () => { setError(""); setStep((s) => Math.max(s - 1, 0)); };
  const jumpTo = (i) => { if (i < step) { setError(""); setStep(i); } };

  // Enter inside a field runs the step's primary action: Continue / Send code /
  // Confirm. (Textareas keep Enter for new lines and don't submit.)
  const onSubmitStep = (e) => {
    e.preventDefault();
    if (stepKey === "review") { if (!submitting) submit(); return; }
    // On the contact step, if the code hasn't been sent yet, Enter sends it.
    if (stepKey === "contact" && !otpSent) { if (contactReady) sendOtp(); return; }
    if (canContinue()) goNext();
  };

  // Auto-advance: once a step's info is entered, move on without a "Continue"
  // tap. Only fired from discrete actions (address picked, slot chosen, OTP
  // filled) — free-text steps (details, contact) keep their button. The short
  // delay lets the selection state show before we move.
  const advance = () => { setError(""); setStep((s) => Math.min(s + 1, steps.length - 1)); };
  const advanceSoon = (ms = 380) => setTimeout(advance, ms);

  // Picking a service auto-advances to the address step — one less tap up front.
  const pickService = (id) => {
    set({ serviceId: id });
    setError("");
    trackBookingServiceChosen(id, SERVICE_CONTENT[id]?.title);
    setTimeout(() => setStep((s) => (s === 0 ? 1 : s)), 220);
  };

  // Real OTP via Firebase Phone Auth. signInWithPhoneNumber texts the code and
  // returns a confirmationResult we later confirm() with the entered code. The
  // verifier is an invisible reCAPTCHA rendered into #bk-recaptcha.
  const sendOtp = async () => {
    if (sendingOtp) return;
    setError(""); setSendingOtp(true);
    trackPhoneCodeRequested(form.countryCode, otpSent);
    try {
      const { auth, RecaptchaVerifier, signInWithPhoneNumber } = await (await fb()).authApi();
      if (!recaptchaRef.current) {
        recaptchaRef.current = new RecaptchaVerifier(auth, "bk-recaptcha", { size: "invisible" });
      }
      confirmationRef.current = await signInWithPhoneNumber(auth, e164(), recaptchaRef.current);
      setOtpSent(true); setOtpVerified(false); setResendIn(30); set({ otp: ["", "", "", "", "", ""] });
    } catch (err) {
      console.error("[sendOtp]", err);
      trackPhoneCodeUndelivered(err?.code);
      setError("We couldn't send the code. Check the number and try again.");
      // Reset the verifier so the next attempt gets a fresh challenge.
      try { recaptchaRef.current?.clear(); } catch (_) { /* noop */ }
      recaptchaRef.current = null;
    } finally {
      setSendingOtp(false);
    }
  };
  const otpRefs = useRef([]);
  // Auto-focus the first OTP box the moment the code is sent, so you can type
  // it immediately without clicking into the field.
  useEffect(() => {
    if (stepKey !== "contact" || !otpSent) return;
    const t = setTimeout(() => otpRefs.current[0]?.focus(), 80);
    return () => clearTimeout(t);
  }, [stepKey, otpSent]);
  const setOtpDigit = (i, v) => {
    const d = v.replace(/\D/g, "").slice(-1);
    const next = [...form.otp]; next[i] = d; set({ otp: next });
    if (d && i < 5) otpRefs.current[i + 1]?.focus();
    // All 6 digits in → verify with Firebase, then advance to review on success.
    if (next.join("").length === 6) verifyOtp(next.join(""));
  };

  const verifyOtp = async (code) => {
    if (!confirmationRef.current || verifyingOtp) return;
    setVerifyingOtp(true); setError("");
    try {
      const cred = await confirmationRef.current.confirm(code);
      setOtpVerified(true);
      // The one moment on this site where a visitor becomes a known account.
      // Without this, a discover-on-web / book-in-app journey can never be
      // stitched to the app half of itself.
      setAnalyticsUser(cred?.user?.uid);
      trackPhoneVerified();
      advanceSoon(320);
    } catch (err) {
      console.error("[verifyOtp]", err);
      trackPhoneCodeRejected(err?.code);
      setError("That code didn't match. Please try again.");
      set({ otp: ["", "", "", "", "", ""] });
      setTimeout(() => otpRefs.current[0]?.focus(), 60);
    } finally {
      setVerifyingOtp(false);
    }
  };

  const onPickPhotos = (e) => {
    const files = Array.from(e.target.files || []).slice(0, 4 - form.photos.length);
    // Keep the File object too — needed to upload to Storage on submit.
    const added = files.map((f) => ({ url: URL.createObjectURL(f), name: f.name, file: f }));
    set({ photos: [...form.photos, ...added] });
    e.target.value = "";
  };

  // Uploads the picked photos to Storage (same path the app uses:
  // job_images/{uid}/…) and returns their download URLs for jobImages.
  const uploadWebPhotos = async (uid) => {
    const { storage, ref: storageRef, uploadBytes, getDownloadURL } =
      await (await fb()).storageApi();
    const urls = [];
    const ts = Date.now();
    for (let i = 0; i < form.photos.length; i++) {
      const file = form.photos[i]?.file;
      if (!file) continue;
      const r = storageRef(storage, `job_images/${uid}/${ts}_${i}.jpg`);
      await uploadBytes(r, file);
      urls.push(await getDownloadURL(r));
    }
    return urls;
  };
  const removePhoto = (i) => set({ photos: form.photos.filter((_, x) => x !== i) });

  const submit = async () => {
    if (submitting) return;
    setSubmitting(true); setError("");
    trackBookingSubmitted(svc?.title || form.serviceId);
    try {
      // Upload any job photos first so their URLs ride along in the payload.
      let jobImages = [];
      const { auth } = await (await fb()).authApi();
      const uid = auth.currentUser?.uid;
      if (uid && form.photos.length) {
        try {
          jobImages = await uploadWebPhotos(uid);
        } catch (upErr) {
          console.error("[web photo upload]", upErr);
          // Non-fatal — proceed without photos rather than block the booking.
          // Silent to the customer on purpose, which is precisely why it needs
          // an event: a pro quoting a job blind because the photos never
          // arrived is a failure nobody would otherwise ever hear about.
          trackPhotoUploadFailed(upErr?.code || upErr?.message, form.photos.length);
        }
      }
      const { functions, httpsCallable } = await (await fb()).functionsApi();
      const call = httpsCallable(functions, "processWebBooking");
      await call({
        customerName: form.name.trim(),
        phone: e164(),
        serviceCategory: form.serviceId,
        serviceName: svc?.title || form.serviceId,
        serviceAddress: form.address,
        serviceCity: form.city,
        serviceProvince: form.province,
        servicePostalCode: form.postalCode,
        serviceGeoPoint: { lat: form.lat, lng: form.lng },
        scheduledDate: form.date,
        scheduledTimeSlot: form.timeSlot,
        details: form.details,
        jobImages,
      });
      setSubmitting(false); setDone(true);
      trackBookingCreated({
        serviceName: svc?.title || form.serviceId,
        city: form.city,
        hasPhotos: form.photos.length > 0,
      });
    } catch (err) {
      console.error("[processWebBooking]", err);
      setSubmitting(false);
      trackBookingFailed(err?.code || err?.message);
      setError(err?.message || "Something went wrong submitting your booking. Please try again.");
    }
  };

  if (done) return <SuccessView form={form} svc={svc} appLinks={appLinks} onHome={() => navigate("/")} variant={variant} accent={accent} />;

  const pct = Math.round(((step + 1) / steps.length) * 100);

  /* ── Shared step body (both variants render the same steps) ──────────────── */
  const stepContent = (
    <form className="bk-step-anim" key={step} onSubmit={onSubmitStep}>
      {stepKey === "service" && (
        <StepShell as={StepHeading} icon="bi-grid-3x3-gap-fill" title="What do you need done?" sub="Choose the service you're booking.">
          <div className="bk-search">
            <i className="bi bi-search" />
            <input placeholder="Search services…" value={form.serviceQuery} onChange={(e) => set({ serviceQuery: e.target.value })} />
          </div>
          <div className="bk-service-grid">
            {filteredServices.map((s) => (
              <button key={s.id} type="button"
                className={`bk-service-tile ${form.serviceId === s.id ? "is-sel" : ""}`}
                style={{ "--tile": s.accent || "var(--brand)" }}
                onClick={() => pickService(s.id)}>
                <span className="bk-service-ic"><i className={`bi ${s.icon || "bi-briefcase"}`} /></span>
                <span className="bk-service-name">{s.title}</span>
                {form.serviceId === s.id && <i className="bi bi-check-circle-fill bk-service-check" />}
              </button>
            ))}
            {filteredServices.length === 0 && <p className="bk-empty">No services match “{form.serviceQuery}”.</p>}
          </div>
        </StepShell>
      )}

      {stepKey === "when" && (
        <StepShell as={StepHeading} icon="bi-geo-alt-fill" title="Where and when?" sub={`Your address and a preferred time. We currently serve ${SERVICE_AREA_LABEL}.`}>
          <AddressStep form={form} set={set} enabledCities={enabledCities} onConfirm={() => {
            // Address just picked — if date + time are already set, move on.
            if (form.date && form.timeSlot && !(form.timeSlot === "9 AM - 1 PM" && isMorningBlocked(form.date))) advanceSoon(500);
          }} />

          <label className="bk-field bk-when-date">
            <span>Date</span>
            <div className="bk-input-icon">
              <i className="bi bi-calendar3" />
              <input
                type="date"
                min={new Date().toISOString().split("T")[0]}
                max={new Date(Date.now() + MAX_ADVANCE_DAYS * 864e5).toISOString().split("T")[0]}
                value={form.date}
                // Open the native calendar on a click/focus anywhere in the field,
                // not just the small icon (supported browsers). Guarded: showPicker
                // throws NotAllowedError when called without a direct user gesture.
                onClick={(e) => { try { e.currentTarget.showPicker?.(); } catch { /* needs gesture */ } }}
                onFocus={(e) => { try { e.currentTarget.showPicker?.(); } catch { /* needs gesture */ } }}
                onChange={(e) => {
                  const v = e.target.value;
                  // Clear a now-blocked morning slot, exactly like the app.
                  const patch = { date: v };
                  const clears = form.timeSlot === "9 AM - 1 PM" && isMorningBlocked(v);
                  if (clears) patch.timeSlot = "";
                  set(patch);
                  // How far out they book is the useful number — the calendar
                  // date itself tells a report nothing.
                  if (v) {
                    const days = Math.round(
                      (new Date(`${v}T00:00:00`) - new Date(new Date().toDateString())) / 864e5,
                    );
                    trackBookingDateChosen(days);
                  }
                  // Date completes the trio (address + slot already set) → advance.
                  if (v && !clears && form.timeSlot && addressReady) advanceSoon();
                }}
              />
            </div>
          </label>
          <span className="bk-field-label">Time window</span>
          <div className="bk-slots">
            {TIME_SLOTS.map((t) => {
              const blocked = t.id === "9 AM - 1 PM" && isMorningBlocked(form.date);
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={blocked}
                  className={`bk-slot ${form.timeSlot === t.id ? "is-sel" : ""} ${blocked ? "is-blocked" : ""}`}
                  onClick={() => {
                    if (blocked) return;
                    set({ timeSlot: t.id });
                    trackBookingTimeChosen(t.id);
                    // Slot completes the trio (address + date already set) → advance.
                    if (addressReady && form.date) advanceSoon();
                  }}
                >
                  <i className={`bi ${t.icon}`} />
                  <strong>{t.label}</strong>
                  <small>{blocked ? "Unavailable" : t.sub}</small>
                </button>
              );
            })}
          </div>
          {isMorningBlocked(form.date) && (
            <p className="bk-hint bk-slot-note">
              <i className="bi bi-info-circle" /> Morning (9 AM–1 PM) is unavailable for tomorrow after noon, so pick the afternoon slot or a later day.
            </p>
          )}
        </StepShell>
      )}

      {stepKey === "details" && (
        <StepShell
          as={StepHeading}
          icon="bi-card-text"
          title="Tell the pro about the job"
          sub="A short description helps them quote accurately. Add a photo if it helps."
        >
          <label className="bk-field">
            <span>Work details</span>
            <textarea rows={4} placeholder={detailPlaceholder} value={form.details} onChange={(e) => set({ details: e.target.value })} />
          </label>
          <span className="bk-field-label">Photos <em>(optional, up to 4)</em></span>
          <PhotoGrid photos={form.photos} onAdd={onPickPhotos} onRemove={removePhoto} />
        </StepShell>
      )}

      {stepKey === "contact" && (
        <StepShell
          as={StepHeading}
          icon="bi-person-fill"
          title="Almost done"
          sub={otpSent
            ? `Enter the 6-digit code we texted to ${form.countryCode} ${form.phone}.`
            : "We'll text a code to confirm your number, no password needed."}
        >
          <label className="bk-field">
            <span>Your name</span>
            <div className="bk-input-icon">
              <i className="bi bi-person" />
              <input placeholder="Full name" value={form.name} onChange={(e) => set({ name: e.target.value })} />
            </div>
          </label>
          <label className="bk-field">
            <span>Mobile number</span>
            <div className="bk-phone">
              {PHONE_COUNTRIES.length > 1 ? (
                <select
                  className="bk-cc bk-cc-select"
                  value={form.countryCode}
                  onChange={(e) => set({ countryCode: e.target.value })}
                  aria-label="Country code"
                >
                  {PHONE_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>{c.flag} {c.code}</option>
                  ))}
                </select>
              ) : (
                <span className="bk-cc">{form.countryCode}</span>
              )}
              <input inputMode="tel" placeholder="123 456 7890" value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
            </div>
            <small className="bk-hint">You'll use this same number to sign in on the app and continue.</small>
          </label>

          {otpSent ? (
            <div className="bk-verify">
              <span className="bk-field-label">Verification code</span>
              <div className="bk-otp">
                {form.otp.map((d, i) => (
                  <input key={i} ref={(el) => (otpRefs.current[i] = el)} inputMode="numeric" maxLength={1} value={d}
                    onChange={(e) => setOtpDigit(i, e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Backspace" && !d && i > 0) otpRefs.current[i - 1]?.focus(); }} />
                ))}
              </div>
              <div className="bk-resend">
                {resendIn > 0
                  ? <span>Resend code in {resendIn}s</span>
                  : <button type="button" onClick={sendOtp} disabled={sendingOtp}>{sendingOtp ? "Sending…" : "Resend code"}</button>}
              </div>
              {verifyingOtp && <p className="bk-demo-note"><i className="bi bi-hourglass-split" /> Verifying code…</p>}
            </div>
          ) : (
            <ul className="bk-addr-perks">
              <li><i className="bi bi-shield-lock-fill" /> Your number is only used to confirm this request.</li>
              <li><i className="bi bi-chat-dots-fill" /> Your matched pro reaches you in-app once you book.</li>
            </ul>
          )}
          {/* Invisible reCAPTCHA container required by Firebase Phone Auth. */}
          <div id="bk-recaptcha" />
        </StepShell>
      )}

      {stepKey === "review" && (
        <StepShell as={StepHeading} icon="bi-check2-circle" title="Review your request" sub="Confirm the details before we notify local pros.">
          <div className="bk-review">
            <ReviewRow icon={svc?.icon || "bi-tools"} label="Service" value={svc?.title} />
            <ReviewRow icon="bi-calendar3" label="When" value={`${form.date} · ${slot?.sub || form.timeSlot}`} />
            <ReviewRow icon="bi-geo-alt" label="Address" value={form.address} wide />
            <ReviewRow icon="bi-card-text" label="Details" value={form.details} wide />
            <ReviewRow icon="bi-person" label="Name" value={form.name} />
            <ReviewRow icon="bi-telephone" label="Phone" value={`${form.countryCode} ${form.phone}`} />
            {form.photos.length > 0 && <ReviewRow icon="bi-images" label="Photos" value={`${form.photos.length} attached`} wide />}
          </div>
        </StepShell>
      )}
      {/* Enables Enter-to-submit across the step's inputs. */}
      <button type="submit" className="bk-hidden-submit" tabIndex={-1} aria-hidden="true" />
    </form>
  );

  /* ── Shared footer nav ──────────────────────────────────────────────────── */
  const footerNav = (
    <div className="bk-nav-inner">
      {step > 0 ? (
        <button type="button" className="bk-btn bk-btn-ghost" onClick={goBack}><i className="bi bi-arrow-left" /> Back</button>
      ) : isCard ? (
        <span className="bk-nav-spacer" />
      ) : (
        <Link to="/" className="bk-btn bk-btn-ghost">Cancel</Link>
      )}
      {stepKey === "review" ? (
        <button type="button" className="bk-btn bk-btn-primary" disabled={submitting} onClick={submit}>
          {submitting ? <><span className="bk-spin" /> Sending…</> : <>Confirm request <i className="bi bi-check-lg" /></>}
        </button>
      ) : stepKey === "contact" && !otpSent ? (
        <button type="button" className="bk-btn bk-btn-primary" disabled={!contactReady || sendingOtp} onClick={sendOtp}>
          {sendingOtp ? <><span className="bk-spin" /> Sending…</> : <>Send code <i className="bi bi-arrow-right" /></>}
        </button>
      ) : (
        <button type="button" className="bk-btn bk-btn-primary" disabled={!canContinue()} onClick={goNext}>
          Continue <i className="bi bi-arrow-right" />
        </button>
      )}
    </div>
  );

  /* ── Embedded card variant ──────────────────────────────────────────────── */
  if (isCard) {
    return (
      <div className="bkc" style={{ "--bk-accent": accent }}>
        <div className="bkc-progress-row">
          <span className="bkc-step-count">Step {step + 1} <em>of {steps.length}</em></span>
          <div className="bk-progress bkc-progress"><span style={{ width: `${pct}%` }} /></div>
        </div>
        <div className="bk-card bkc-card">
          {stepContent}
          {error && <p className="bk-error"><i className="bi bi-exclamation-circle" /> {error}</p>}
        </div>
        <div className="bk-nav bkc-nav">{footerNav}</div>
      </div>
    );
  }

  /* ── Full-page variant ──────────────────────────────────────────────────── */
  return (
    <div className="bk-page" style={{ "--bk-accent": accent }}>
      <Seo title="Book a service | Prolper" description="Request a local pro in minutes." path="/book" noindex />

      <header className="bk-top">
        <Link to="/" className="bk-brand"><i className="bi bi-arrow-left" /> Prolper</Link>
        <span className="bk-step-count">Step {step + 1} <em>of {steps.length}</em></span>
      </header>
      <div className="bk-progress"><span style={{ width: `${pct}%` }} /></div>

      <main className="bk-main">
        <div className="bk-layout">
          {/* ── Live summary rail (desktop) ─────────────────────────────── */}
          <aside className="bk-summary">
            <div className="bk-summary-head">
              <span className="bk-summary-kicker">Your request</span>
              <h2>{svc ? svc.title : "New booking"}</h2>
            </div>
            <ol className="bk-timeline">
              <SummaryItem active={stepKey === "service"} done={!!form.serviceId} icon="bi-grid-3x3-gap-fill"
                label="Service" value={svc?.title} onClick={() => jumpTo(0)} />
              <SummaryItem active={stepKey === "when"} done={!!form.address && !!form.date && !!form.timeSlot} icon="bi-geo-alt-fill"
                label="Location & time" value={form.address ? `${form.address}${form.date ? " · " + form.date : ""}${slot ? " · " + slot.label : ""}` : ""} onClick={() => jumpTo(1)} />
              <SummaryItem active={stepKey === "details"} done={form.details.trim().length > 2} icon="bi-card-text"
                label="Details" value={form.details} onClick={() => jumpTo(2)} />
              <SummaryItem active={stepKey === "contact"} done={phoneOk && form.name.length > 1 && otpSent && otpVerified} icon="bi-person-fill"
                label="Your info" value={form.name ? `${form.name} · ${form.countryCode} ${form.phone}` : ""} onClick={() => jumpTo(3)} last />
            </ol>
            <div className="bk-summary-foot">
              <i className="bi bi-shield-lock" /> No payment now. You'll confirm in the app.
            </div>
          </aside>

          {/* ── Step card ───────────────────────────────────────────────── */}
          <div className="bk-card">
            {stepContent}
            {error && <p className="bk-error"><i className="bi bi-exclamation-circle" /> {error}</p>}
          </div>
        </div>
      </main>

      <footer className="bk-nav">{footerNav}</footer>
    </div>
  );
}

function SummaryItem({ active, done, icon, label, value, onClick, last }) {
  return (
    <li className={`bk-tl ${active ? "is-active" : ""} ${done ? "is-done" : ""} ${last ? "is-last" : ""}`} onClick={done && !active ? onClick : undefined}>
      <span className="bk-tl-node"><i className={`bi ${done && !active ? "bi-check-lg" : icon}`} /></span>
      <div className="bk-tl-body">
        <span className="bk-tl-label">{label}</span>
        <span className={`bk-tl-value ${value ? "" : "is-empty"}`}>{value || "Not set yet"}</span>
      </div>
    </li>
  );
}

function AddressStep({ form, set, onConfirm, enabledCities }) {
  // Reported once per flow, whichever way the address arrives — onManualChange
  // runs on every keystroke, so an unguarded call would fire on each letter.
  const addressReported = useRef(false);
  const reportAddress = (entryMethod, city) => {
    if (addressReported.current) return;
    addressReported.current = true;
    trackBookingAddressEntered(entryMethod, city);
  };
  // Reported once per city, not once per flow — someone who tries Barrie and
  // then Guelph is telling us about two markets, and both are worth knowing.
  // Manual mode gave no feedback at all when the typed address named no served
  // city — the field just refused to stick, with nothing on screen saying why.
  // Debounced so it appears once they've stopped typing, not mid-address.
  const [manualUnmatched, setManualUnmatched] = useState(false);
  const unmatchedTimer = useRef(null);
  const unmatchedReported = useRef(false);
  useEffect(() => () => clearTimeout(unmatchedTimer.current), []);

  const unservedReported = useRef(new Set());
  const reportUnserved = (city, entryMethod) => {
    const key = (city || "unknown").toLowerCase();
    if (unservedReported.current.has(key)) return;
    unservedReported.current.add(key);
    trackUnservedCityEntered(city, entryMethod);
  };
  const { ready, error } = useGoogleMaps();
  const cities = enabledCities || FALLBACK_CITIES;
  const served = (c) => cities.has((c || "").trim().toLowerCase());

  /**
   * Which served city (if any) a free-text address names — manual-entry only.
   *
   * A plain substring scan is wrong here: "45 King St, Oshawa" contains "king",
   * and several Ontario city names double as very common street names (King,
   * Brock, Markham, Aurora). So:
   *   - require a word boundary, so "Kingston Rd" never matches King; and
   *   - take the LAST match in the string, because an address puts the street
   *     first and the city last ("123 Brock St, Whitby" -> Whitby), breaking
   *     ties on the longer name so "Richmond Hill" beats a bare "Richmond".
   */
  const matchCity = (text) => {
    const t = (text || "").toLowerCase();
    let best = null;
    for (const [lower, proper] of cities) {
      const re = new RegExp(`(^|[^a-z])${escapeRe(lower)}(?![a-z])`, "g");
      for (let m = re.exec(t); m; m = re.exec(t)) {
        const at = m.index + m[1].length;
        if (!best || at > best.at || (at === best.at && lower.length > best.len)) {
          best = { proper, at, len: lower.length };
        }
      }
    }
    return best ? best.proper : "";
  };
  const [query, setQuery] = useState(form.address || "");
  const [preds, setPreds] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [unsupported, setUnsupported] = useState(""); // city name when we don't serve it
  const [placesFailed, setPlacesFailed] = useState(false); // autocomplete call errored
  const placesRef = useRef(null); // google.maps.places namespace (new API)
  const sessionRef = useRef(null);
  const debounceRef = useRef(null);

  // Maps unavailable (ad-blocker / failed load / restricted key) OR the
  // autocomplete request itself failed → fall back to manual entry.
  const manualMode = error || placesFailed;

  useEffect(() => {
    if (!ready || !window.google?.maps?.places) return;
    try {
      placesRef.current = window.google.maps.places;
      sessionRef.current = new placesRef.current.AutocompleteSessionToken();
    } catch { /* fall back to manual entry */ }
  }, [ready]);

  // Manual fallback: accept the address only if it names a city we serve.
  const onManualChange = (v) => {
    setQuery(v);
    const matched = matchCity(v);
    clearTimeout(unmatchedTimer.current);
    setManualUnmatched(false); // hide while they're still editing
    if (matched && v.trim().length > 6) {
      setUnsupported("");
      // Fallback coords are that CITY's centre, not a single fixed point, so a
      // Brock or Clarington job fans out to pros near the customer rather than
      // to Mississauga. No postal code from free text — the app resolves it
      // later by geocoding the address the customer typed.
      const c = cityCenter(matched);
      set({ address: v.trim(), city: matched, province: "ON", postalCode: "", lat: c.lat, lng: c.lng });
      reportAddress("manual", matched);
    } else {
      if (v.trim().length > 6) {
        unmatchedTimer.current = setTimeout(() => {
          setManualUnmatched(true);
          if (!unmatchedReported.current) {
            unmatchedReported.current = true;
            trackAddressUnmatched();
          }
        }, 700);
      }
      // Deliberately no unserved-city event here. When matchCity fails, the only
      // thing we hold is the raw typed string — which is a full street address,
      // and the one kind of value that must never reach GA4. Firing with an
      // "unknown" city instead would flood the report that exists to RANK
      // cities. Manual mode is also just the Places-blocked fallback, so the
      // volume is small; the autocomplete path above carries the real signal.
      set({ address: "", city: "", province: "", postalCode: "", lat: null, lng: null });
    }
  };

  // If we flip into manual mode while the user already typed something, re-parse
  // it so their address (and fallback coords) get applied without re-typing.
  useEffect(() => {
    if (manualMode && query.trim().length > 6) onManualChange(query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manualMode]);

  const onChange = (v) => {
    setQuery(v);
    setUnsupported("");
    set({ address: "", city: "", province: "", lat: null, lng: null });
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const places = placesRef.current;
    if (!places || v.trim().length < 3) { setPreds([]); setOpen(false); return; }
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        // New Places API — AutocompleteSuggestion (the AutocompleteService replacement).
        // Soft-bias to the service-area box, restrict country to Canada. Bias
        // (not restriction) so an out-of-area address still resolves and gets a
        // proper "coming soon" message instead of vanishing from the results.
        const { suggestions } =
          await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input: v.trim(),
            includedRegionCodes: ["ca"],
            locationBias: SERVICE_AREA_BOUNDS,
            sessionToken: sessionRef.current,
          });
        const list = (suggestions || [])
          .map((s) => s.placePrediction)
          .filter(Boolean);
        setPreds(list);
        setOpen(true);
      } catch {
        // Autocomplete unavailable (e.g. Places API not enabled for the key) →
        // switch to manual entry so the user isn't stuck.
        setPreds([]); setOpen(false);
        setPlacesFailed(true);
      } finally {
        setLoading(false);
      }
    }, 350);
  };

  const pick = async (p) => {
    setQuery(p.text?.text || "");
    setPreds([]);
    setOpen(false);
    try {
      // New Places API — Place.fetchFields (the PlacesService.getDetails replacement).
      const place = p.toPlace();
      await place.fetchFields({ fields: ["addressComponents", "formattedAddress", "location"] });
      sessionRef.current = new placesRef.current.AutocompleteSessionToken();
      const comp = place.addressComponents || [];
      const g = (type) => comp.find((c) => c.types.includes(type))?.longText || "";
      const city = g("locality") || g("postal_town") || g("sublocality") || "";
      const province = g("administrative_area_level_1");
      // Canada splits the postal code across postal_code (+ optional suffix).
      const postalCode = [g("postal_code"), g("postal_code_suffix")]
        .filter(Boolean).join(" ").trim();
      const lat = place.location?.lat?.() ?? null;
      const lng = place.location?.lng?.() ?? null;
      if (!served(city)) {
        reportUnserved(city, "autocomplete");
        setUnsupported(city || "your area");
        set({ address: "", city: "", province: "", postalCode: "", lat: null, lng: null });
        return;
      }
      setUnsupported("");
      // formattedAddress already includes the postal code, so the stored address
      // stays "full" (street, city, province, postal) as requested.
      set({ address: place.formattedAddress || p.text?.text || "", city, province, postalCode, lat, lng });
      reportAddress("autocomplete", city);
      onConfirm?.(); // valid address picked → let the step auto-advance if ready
    } catch { /* keep manual value */ }
  };

  const confirmed = served(form.city) && form.address;

  return (
    <div className="bk-field bk-addr">
        <span>Service address</span>
        <div className="bk-input-icon">
          <i className="bi bi-geo-alt" />
          <input
            placeholder={manualMode ? "Enter your full address…" : ready ? "Start typing your address…" : "Loading address search…"}
            value={query}
            onChange={(e) => (manualMode ? onManualChange(e.target.value) : onChange(e.target.value))}
            onFocus={() => !manualMode && preds.length && setOpen(true)}
            autoComplete="off"
          />
          {loading && !manualMode && <span className="bk-addr-spin" />}
        </div>

        {open && preds.length > 0 && (
          <ul className="bk-addr-list">
            {preds.map((p) => (
              <li key={p.placeId} onMouseDown={() => pick(p)}>
                <i className="bi bi-geo-alt" />
                <span>{p.text?.text || p.mainText?.text || ""}</span>
              </li>
            ))}
          </ul>
        )}

        {confirmed && (
          <>
            <div className="bk-addr-ok"><i className="bi bi-check-circle-fill" /> {form.address}</div>
            <div className="bk-addr-momentum">
              <i className="bi bi-people-fill" />
              <span>You're in our service area, and trusted local pros are ready to quote your job.</span>
            </div>
          </>
        )}

        {unsupported && (
          <div className="bk-addr-soon">
            <i className="bi bi-clock-history" />
            <div>
              <strong>Coming soon to {unsupported} 🚧</strong>
              <span>We're not serving {unsupported} yet — we currently cover {SERVICE_AREA_LABEL}. Get the app and we'll notify you when we launch in your area.</span>
            </div>
          </div>
        )}

        {manualMode && manualUnmatched && !confirmed && (
          <div className="bk-addr-soon">
            <i className="bi bi-geo-alt-fill" />
            <div>
              <strong>We couldn't find a city we serve in that address</strong>
              <span>We cover {SERVICE_AREA_LABEL} — check the city name is in there, spelled in full. If you're outside it, get the app and we'll notify you when we launch near you.</span>
            </div>
          </div>
        )}

        {manualMode && !confirmed && !manualUnmatched && <small className="bk-hint">Address autocomplete is blocked in this browser, so type your full address to continue.</small>}
        {!manualMode && !confirmed && !unsupported && <small className="bk-hint">Pick a suggestion so we can match you with local pros.</small>}
    </div>
  );
}

function PhotoGrid({ photos, onAdd, onRemove, lead }) {
  return (
    <div className={`bk-photos ${lead ? "bk-photos-lead" : ""}`}>
      {photos.map((p, i) => (
        <div className="bk-photo" key={i}>
          <img src={p.url} alt="" width="78" height="78" />
          <button type="button" onClick={() => onRemove(i)}><i className="bi bi-x" /></button>
        </div>
      ))}
      {photos.length < 4 && (
        <label className={`bk-photo-add ${lead ? "bk-photo-add-lead" : ""}`}>
          <i className="bi bi-camera" />
          <span>{lead ? (photos.length ? "Add another" : "Add a photo") : "Add"}</span>
          <input type="file" accept="image/*" multiple hidden onChange={onAdd} />
        </label>
      )}
    </div>
  );
}

/* `as` carries the heading level because this flow renders in two places. On
   /book it is the page, so its step title is the h1. Embedded in a service
   page it sits under that page's own h1, and a second h1 there left every
   city page announcing both "Handyman in Guelph" and "Where and when?" as
   top-level headings. */
function StepShell({ icon, title, sub, children, as = "h1" }) {
  /* Assigned rather than destructured under an alias: this config has no
     eslint-plugin-react, so JSX use does not count as a read and only
     capitalised *variables* are exempt via varsIgnorePattern. */
  const Heading = as;
  return (
    <div className="bk-step">
      <div className="bk-step-ic"><i className={`bi ${icon}`} /></div>
      <Heading className="bk-title">{title}</Heading>
      {sub && <p className="bk-sub">{sub}</p>}
      <div className="bk-body">{children}</div>
    </div>
  );
}

function ReviewRow({ icon, label, value, wide }) {
  return (
    <div className={`bk-review-row ${wide ? "is-wide" : ""}`}>
      <i className={`bi ${icon}`} />
      <div>
        <span className="bk-review-label">{label}</span>
        <span className="bk-review-value">{value || "Not set"}</span>
      </div>
    </div>
  );
}

function SuccessView({ form, svc, appLinks, onHome, variant, accent }) {
  const isCard = variant === "card";
  const Heading = isCard ? "h2" : "h1";
  const qr = useQrLinks();
  const inner = (
    <div className="bk-success-card">
      <div className="bk-success-check"><i className="bi bi-check-lg" /></div>
      <Heading>Your request is in! 🎉</Heading>
      <p className="bk-success-sub">
        We're notifying local pros for <strong>{svc?.title || "your service"}</strong>. You'll get a quote soon.
      </p>
      <div className="bk-next">
        <div className="bk-next-head">
          <i className="bi bi-phone" />
          <div>
            <strong>Finish in the app</strong>
            <span>Sign up with this number to chat, get quotes, and pay.</span>
          </div>
        </div>
        <div className="bk-next-phone">
          <i className="bi bi-telephone-fill" />
          <span>Sign up with <b>{form.countryCode} {form.phone}</b></span>
        </div>
        <p className="bk-next-tip"><i className="bi bi-exclamation-circle" /> Use this exact number to link your booking.</p>
        {qr?.customer && (
          <div className="bk-qr-strip bk-qr-strip-success">
            <img src={qr.customer} alt="Scan to download the Prolper app" width="240" height="240" loading="lazy" />
            <div>
              <strong>Scan to get the app</strong>
              <span>Point your phone camera here to download Prolper.</span>
            </div>
          </div>
        )}
        <div className="bk-stores">
          <a href={appLinks?.customer_ios || "#"} className="bk-store" target="_blank" rel="noopener noreferrer" onClick={() => trackStoreOpened("ios", "booking_success", "customer")}><i className="bi bi-apple" /> App Store</a>
          <a href={appLinks?.customer_android || "#"} className="bk-store" target="_blank" rel="noopener noreferrer" onClick={() => trackStoreOpened("android", "booking_success", "customer")}><i className="bi bi-google-play" /> Google Play</a>
        </div>
      </div>
      {!isCard && <button type="button" className="bk-btn bk-btn-ghost bk-home" onClick={onHome}>Back to home</button>}
    </div>
  );

  if (isCard) {
    return <div className="bkc bkc-success" style={{ "--bk-accent": accent || "var(--brand)" }}>{inner}</div>;
  }
  return (
    <div className="bk-page bk-success" style={{ "--bk-accent": accent || svc?.accent || "var(--brand)" }}>
      <Seo title="Request sent | Prolper" description="Your service request was sent." path="/book" noindex />
      {inner}
    </div>
  );
}
