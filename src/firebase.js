// Import Firebase SDK modules
import { initializeApp } from "firebase/app";

// Firebase configuration using environment variables
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

/*
 * App Check — required by Firebase AI Logic, which rejects calls with
 * 401 "Firebase App Check token is invalid" without it.
 *
 * The site key here is PUBLIC by design (it is a reCAPTCHA site key, visible
 * in every page that uses reCAPTCHA); the secret half never leaves Google.
 * That is what makes this safe to ship in the bundle, unlike a Gemini API key.
 *
 * Guarded on the env var so a missing key degrades the chat rather than
 * breaking the site: Firestore and Auth aren't App Check-enforced, so they
 * keep working. Started on demand rather than at import — see startAppCheck().
 */
/*
 * DANGER: App Check is all-or-nothing across the SDK. Once initialized, the
 * Firestore/Auth/Storage clients WAIT for an App Check token before sending
 * any request. If attestation can't complete — a bad reCAPTCHA secret, an
 * unregistered app — getToken never resolves and every Firestore read on the
 * site silently stops: the booking city gate, the chat's FAQs, and the legal
 * and privacy pages, which load their markdown at runtime.
 *
 * That is exactly what happened in production, so initialization now needs an
 * explicit opt-in as well as a key. Turn VITE_FIREBASE_APPCHECK_ENABLED on
 * only after confirming the App Check exchange returns 200 — never on the
 * assumption that the console config looks right.
 */
const APPCHECK_SITE_KEY = import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY;
const APPCHECK_ENABLED = import.meta.env.VITE_FIREBASE_APPCHECK_ENABLED === "true";

/*
 * PERF: App Check used to initialize here, at module scope. ReCaptchaV3Provider
 * injects gstatic's recaptcha__en.js the moment it is constructed — 344 KB of
 * third-party JavaScript, 188 KB of it unused, downloaded on EVERY page load by
 * every visitor. Firebase AI Logic is the only App Check-enforced service on
 * this site and it is only ever reached from the chat helper, so the cost was
 * being paid on 100% of page views to serve a feature used on a fraction of
 * them.
 *
 * It is now started on demand from getChatModel() below. Initializing App Check
 * after Firestore/Auth already exist is supported: clients created earlier pick
 * up tokens once it is running.
 *
 * Idempotent by the _started flag rather than by try/catch, because a second
 * initializeAppCheck() with a different config throws rather than no-ops.
 */
let _appCheckStarted = false;
async function startAppCheck() {
  if (_appCheckStarted) return;
  _appCheckStarted = true;
  if (!APPCHECK_SITE_KEY || !APPCHECK_ENABLED) {
    if (import.meta.env.DEV) {
      console.warn(
        "[appcheck] disabled (needs VITE_FIREBASE_APPCHECK_SITE_KEY and VITE_FIREBASE_APPCHECK_ENABLED=true). " +
        "The chat falls back to its FAQ answers; every other Firestore-backed feature works normally."
      );
    }
    return;
  }
  // On localhost, register the token this prints in Console > App Check >
  // Website (web) > Manage debug tokens, or local dev gets 401s.
  if (import.meta.env.DEV) {
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
  try {
    // Dynamic so firebase/app-check lands in the chat's chunk, not the one
    // every page loads.
    const { initializeAppCheck, ReCaptchaEnterpriseProvider, ReCaptchaV3Provider } =
      await import("firebase/app-check");
    // App Check offers reCAPTCHA Enterprise (the console default) and
    // reCAPTCHA v3. The two issue different site keys and are not
    // interchangeable — using the wrong provider fails as an opaque 401 — so
    // it is selectable rather than assumed.
    const Provider =
      import.meta.env.VITE_FIREBASE_APPCHECK_PROVIDER === "v3"
        ? ReCaptchaV3Provider
        : ReCaptchaEnterpriseProvider;
    initializeAppCheck(app, {
      provider: new Provider(APPCHECK_SITE_KEY),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    console.error("[appcheck] init failed", err);
  }
}

// Initialize Firebase services
// NB: no getAnalytics() here on purpose. It initialises a SECOND GA4 stream —
// the Firebase-linked property that both mobile apps report into — and starts
// sending automatic page_view / session_start / first_visit events to it, while
// this site's own events go to G-4D189SVESC via gtag.js in index.html. That
// split web traffic across two properties and inflated the app property's user
// counts with website visitors. All site measurement lives in src/analytics.js.
//
// PERF: each service is created on FIRST USE, and its SDK is imported
// dynamically at that point. Building them all at module scope meant any page
// that touched Firestore — the QR lookup and the service manifest, so every
// page — also constructed Auth, which fetches a 93 KB __/auth/iframe.js from
// firebaseapp.com. The home page has no sign-in on it and was paying for one.
//
// Each accessor returns the service alongside the SDK's own exports, so a
// caller needs a single await:
//
//     const { db, collection, getDocs } = await firestoreApi();
//
// The instances are memoised, so repeat calls are just the resolved import.
let _db, _storage, _auth, _functions;

export async function firestoreApi() {
  const mod = await import("firebase/firestore");
  _db ??= mod.getFirestore(app);
  return { ...mod, db: _db };
}

export async function authApi() {
  const mod = await import("firebase/auth");
  _auth ??= mod.getAuth(app);
  return { ...mod, auth: _auth };
}

export async function storageApi() {
  const mod = await import("firebase/storage");
  _storage ??= mod.getStorage(app);
  return { ...mod, storage: _storage };
}

export async function functionsApi() {
  const mod = await import("firebase/functions");
  // Callable functions live in us-central1 (matches the deployed region).
  _functions ??= mod.getFunctions(app, "us-central1");
  return { ...mod, functions: _functions };
}

/**
 * Gemini via Firebase AI Logic, for the on-site chat helper.
 *
 * Deliberately NOT a raw Gemini API key: a key in the bundle is a key anyone
 * can lift and bill to us. Firebase AI Logic authenticates with the Firebase
 * project instead and is meant to be gated by App Check — see the setup notes
 * in src/components/ChatHelper/ChatHelper.jsx.
 *
 * Created lazily so a visitor who never opens the chat pays no bundle-init
 * cost, and so a project without the AI API enabled still loads the site
 * normally instead of throwing at import time.
 */
let _chatModel = null;
export async function getChatModel(systemInstruction) {
  if (_chatModel) return _chatModel;
  // Awaited, not fire-and-forget: Firebase AI Logic rejects calls that arrive
  // before App Check is running with an opaque 401, and the chat reports that
  // as a generic failure. This is the only place App Check is needed, and the
  // only place it is started.
  await startAppCheck();
  const { getAI, getGenerativeModel, GoogleAIBackend } = await import("firebase/ai");
  const ai = getAI(app, { backend: new GoogleAIBackend() });
  _chatModel = getGenerativeModel(ai, {
    // gemini-2.5-flash was retired for this project and now 404s ("no longer
    // available to new users"), which the chat surfaced as a generic failure
    // and silently fell back to canned FAQ answers.
    model: "gemini-3.6-flash",
    systemInstruction,
    // maxOutputTokens covers THINKING tokens as well as the reply, and 3.6
    // spends 250-475 of them before writing a word. The old 400 left ~25 for
    // the answer, so replies came back cut off mid-sentence (MAX_TOKENS).
    // Thinking cannot be switched off on this model — thinkingBudget: 0 is
    // rejected as an invalid argument — so the budget has to absorb it.
    generationConfig: { temperature: 0.4, maxOutputTokens: 800 },
  });
  return _chatModel;
}

export { app };
