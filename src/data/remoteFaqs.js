/* ──────────────────────────────────────────────────────────
   Customer FAQs from Firestore `faqs`, for the chat helper.

   These are written by the team for the website/app, so they cover the
   operational questions the static content doesn't: cancellations, OTP
   trouble, estimates, invoices, account deletion, provider matching.

   Two things about the collection shape, both load-bearing:

   - It contains near-exact DUPLICATES (215 customer docs, 131 unique
     questions). We dedupe on question text, first write wins.
   - `isActive` is absent on most docs (166/215) and is never `false`.
     Filtering on `isActive === true` would silently drop three quarters of
     the FAQs, so we treat missing as active and only exclude an explicit
     `false`.

   CONTENT GUARD: a few docs predate the current catalogue and contradict the
   live site — advertising 150+ categories including plumbing and electrical,
   and listing Hamilton/Guelph/Kitchener as served. Publishing those would
   undo the work of not promising services we don't sell and cities that
   refuse bookings, so they're filtered out here and reported to the console.
   The correct answers for those three topics are the hand-written ones in
   faqAnswers.js, which are generated from the real service and city lists.
   Fixing them in Firestore is the real fix; this is the seatbelt.
   ────────────────────────────────────────────────────────── */
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../firebase";
import { contradictsSite } from "./faqAnswers.js";

let cache = null; // Promise<Array<{question, answer}>>, one fetch per session.

/**
 * Load the active, deduped, non-contradictory customer FAQs.
 * Resolves to [] on any failure — the chat's hand-written answers still work,
 * so a Firestore hiccup degrades the helper rather than breaking it.
 */
export function loadRemoteFaqs() {
  if (cache) return cache;
  cache = (async () => {
    try {
      const snap = await getDocs(
        query(collection(db, "faqs"), where("userType", "==", "customer"))
      );
      const seen = new Set();
      const out = [];
      const rejected = [];
      snap.forEach((d) => {
        const v = d.data() || {};
        const question = String(v.question || "").trim();
        const answer = String(v.answer || "").trim();
        if (!question || !answer) return;
        if (v.isActive === false) return;
        const key = question.toLowerCase();
        if (seen.has(key)) return;
        seen.add(key);

        const reasons = contradictsSite(question, answer);
        if (reasons.length) { rejected.push({ id: d.id, question, reasons }); return; }
        out.push({ question, answer, order: typeof v.order === "number" ? v.order : 999 });
      });
      out.sort((a, b) => a.order - b.order);
      if (rejected.length) {
        console.warn(
          `[faqs] ${rejected.length} Firestore FAQ(s) skipped — they contradict the live site. Fix them in the faqs collection:`,
          rejected
        );
      }
      return out;
    } catch (err) {
      console.error("[faqs] load failed", err);
      return [];
    }
  })();
  return cache;
}
