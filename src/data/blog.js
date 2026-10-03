/* ──────────────────────────────────────────────────────────
   Blog posts.

   Empty on purpose: the page exists and is styled, but there is nothing to
   publish yet. Everything downstream keys off POSTS.length, so the first
   entry added here simultaneously:

     - fills the page instead of the empty state
     - drops the noindex and lets Google index /blog
     - adds /blog to the sitemap
     - shows the "Blog" link in the footer

   Nothing else needs editing. That is deliberate — an empty blog that is
   indexed, linked and listed is worse than no blog: it is a thin page that
   invites Google to judge the site by it, which is the exact complaint the
   SEO audit made about the rest of the content.

   A post looks like this:

     {
       slug: "how-much-does-house-cleaning-cost-in-mississauga",
       title: "How much does house cleaning cost in Mississauga?",
       description: "A 150-char summary; this becomes the meta description.",
       date: "2026-10-02",          // ISO, used for <lastmod> and display
       author: "Prolper",
       readingMinutes: 6,
       tags: ["cleaning", "pricing"],
       body: "...",                  // markdown or JSX, whichever we settle on
     }

   Per-post routes (/blog/:slug) are NOT wired up yet. Adding them means
   deciding how body content is authored and rendered, so it is a separate
   piece of work from having the index page exist.
   ────────────────────────────────────────────────────────── */
export const POSTS = [];

export const HAS_POSTS = POSTS.length > 0;
