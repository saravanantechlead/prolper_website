// Import Firebase SDK modules
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth";
import { getFunctions } from "firebase/functions";
import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";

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
