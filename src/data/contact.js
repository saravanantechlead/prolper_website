/* ──────────────────────────────────────────────────────────
   How to reach Prolper. THE single source of truth.

   These used to live in pages/Contact/Contact.jsx with a comment warning
   that the same strings were duplicated in ContactSection.jsx and in the
   Organization schema in index.html, and that all three had to be changed
   together. They were not: the phone number was updated in December 2026
   and the comment was the only thing keeping three copies in step.

   ContactSection could not simply import from Contact.jsx — Contact.jsx
   renders <ContactSection />, so the import would be circular. Hence this
   module, which neither of them owns and both can import.

   index.html is still a separate copy, because static HTML cannot import a
   JS constant. That one is tagged with a comment pointing back here; it is
   the only duplicate left, and it is checked by `npm run check:contact`.
   ────────────────────────────────────────────────────────── */

export const EMAIL = "contact@prolper.com";

/** Human-readable, for display. */
export const PHONE_DISPLAY = "(647) 460-0115";

/** E.164, for `tel:` hrefs — no spaces, no punctuation. */
export const PHONE_E164 = "+16474600115";

/** schema.org `telephone` format, as used by the Organization markup. */
export const PHONE_SCHEMA = "+1-647-460-0115";

export const LOCATION = "Guelph, Canada";
