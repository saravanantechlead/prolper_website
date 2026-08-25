// Import Firebase SDK modules
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth";
import { getFunctions } from "firebase/functions";
import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";
import { initializeAppCheck, ReCaptchaEnterpriseProvider, ReCaptchaV3Provider } from "firebase/app-check";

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
 * Must run before any service call so requests carry a token. Guarded on the
 * env var so a missing key degrades the chat rather than breaking the site:
 * Firestore and Auth aren't App Check-enforced, so they keep working.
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
if (APPCHECK_SITE_KEY && APPCHECK_ENABLED) {
  // On localhost, register the token this prints in Console > App Check >
  // Website (web) > Manage debug tokens, or local dev gets 401s.
  if (import.meta.env.DEV) {
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
  try {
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
} else if (import.meta.env.DEV) {
  console.warn(
    "[appcheck] disabled (needs VITE_FIREBASE_APPCHECK_SITE_KEY and VITE_FIREBASE_APPCHECK_ENABLED=true). " +
    "The chat falls back to its FAQ answers; every other Firestore-backed feature works normally."
  );
}

// Initialize Firebase services
const analytics = getAnalytics(app);
const db = getFirestore(app);
const storage = getStorage(app);
const auth = getAuth(app);
// Callable functions live in us-central1 (matches the deployed region).
const functions = getFunctions(app, "us-central1");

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
export function getChatModel(systemInstruction) {
  if (_chatModel) return _chatModel;
  const ai = getAI(app, { backend: new GoogleAIBackend() });
  _chatModel = getGenerativeModel(ai, {
    model: "gemini-2.5-flash",
    systemInstruction,
    generationConfig: { temperature: 0.4, maxOutputTokens: 400 },
  });
  return _chatModel;
}

export { db, storage, auth, functions, app };
