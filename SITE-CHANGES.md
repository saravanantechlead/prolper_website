# Prolper Website — Changes & Timeline

A running record of what changed on www.prolper.com, when, and why — plus what is still open and who owns it. Written to keep the SEO audit follow-up on track.

- **Branch:** `v3` (pushed to `origin/v3`). `main` has **not** been updated with any of this yet.
- **Hosting:** Firebase Hosting, project `prolper-apps`
- **Period covered:** 11 September – 3 October 2026
- **Times** are IST (UTC+05:30), taken from the git history.
- **Starting point:** commit `9e21f94` ("Add the GTM container to the site")
- **Trigger:** the MindHawks *SEO and Google Business Profile Audit Report*, dated 8 September 2026
- **3 October 2026:** the service area narrowed from 19 cities to **Mississauga only** — see section 2.
- **Keeping it current:** every commit that changes the site adds its row to the timeline, in the same commit. Section 7 records what was learned along the way.

---

## 1. At a glance

| Area | Before (audit, 8 Sept) | Now |
|---|---|---|
| Lighthouse Performance | 55 | 99 on 11 Sept; on 16 Sept, 90 in one run, then 94 mobile and 100 desktop (see note) |
| First Contentful Paint | 10.9 s | 0.4 s |
| Largest Contentful Paint | 17.5 s | 0.8 s |
| Total Blocking Time | 310 ms | 0 ms |
| Page weight | 7,192 KiB | ~680 KiB |
| Accessibility | 91 | 100 |
| Pre-rendered pages | none linked for About; 136 total | 46 (was 141 before the Mississauga change) |
| Sitemap | one file, 136 URLs, no `lastmod` | index + 3 files, 44 URLs, real `lastmod` |
| Unknown URLs | 200 + a copy of the homepage | real **404** page |
| Social share cards | every page showed the homepage's | each page has its own |

> **Note on scores.** Lighthouse varies run to run, and this site loads about 1.4 MB of Google Tag Manager and GA4 script (section 6). The 90 on 16 Sept was run with those tags on the page, and they account for most of the "unused JavaScript" and "main-thread work" flagged. Compare runs only when they come from the same tool, device and network settings.

---

## 2. Timeline

### Thursday 11 September 2026

| Time | Commit | Change |
|---|---|---|
| 02:16 | `c75ac4a` | **Performance and SEO baseline** (129 files). Details below. |
| 02:26 | `1d6c9c6` | **Every page gets its own `og:title`, `og:description` and `og:url`.** All pages had been sharing the homepage's, so shared city links opened the homepage. The build now fails if a page's canonical or `og:url` is wrong. |
| 04:05 | `2fa31f5` | **New `/locations` page** linking all 125 city and neighbourhood pages, grouped by region. |
| 04:05 | `958b545` | **Meta descriptions shortened on 105 pages.** They had been 161–218 characters; they are now 116–152, which Google shows in full. |
| 04:05 | `44ff3f4` | **Fixed a crash in the pre-render build step** on long runs (an unread network response). |
| 16:41 | `4f4645b` | **Homepage title changed** to *"Book Local Pros in the GTA \| Handyman, Cleaning, Painting \| Prolper"*, as the audit recommended. |
| 17:02 | `6ec4a67` | **New `/contact` page**, where the phone number and email are tappable. The phone and email were also added to the company's structured data (the details Google reads about the business). |
| 17:14 | `39a6fb6` | **`/about` rebuilt** using the wording from the app's own About and How-It-Works screens. The page now uses the site's standard footer; the old one showed "© 2024". |
| 17:21 | `e3de514` | **Deploy safety check added** (section 4). |
| 18:28 | `63009f2` | `/locations` now shows the three services that have no city pages. |

**What went into the baseline commit `c75ac4a`:**
- **Faster first load:**
  - The chat's App Check (and its 344 KB reCAPTCHA script) now loads only when someone opens the chat, not on every page.
  - The Firebase SDK is now split up and loaded only when a feature needs it.
- **Smaller files:**
  - Fonts are now served from our own domain.
  - The icon font was trimmed from 131 KB to 7.6 KB.
  - Unused Bootstrap CSS was removed.
  - Images have properly sized versions for different screens.
- **SEO fixes:**
  - `/about` was not linked from anywhere; it is now linked, pre-rendered and listed in the sitemap.
  - The "Book Now" button in the nav was made smaller.

> **Incident, 11 Sept, about 17:03 IST.** A deploy used `npm run build` instead of `npm run build:prod`, which skips the pre-render step. For roughly 90 minutes every URL served an empty app shell, so crawlers saw no content. A full rebuild and redeploy fixed it, and commit `e3de514` now blocks this mistake.

### Wednesday 16 September 2026

| Time | Commit | Change |
|---|---|---|
| 13:15 | `3820318` | **Share image replaced** with `og-image.jpg` (1200×675) instead of `banner1.png`. |
| 13:15 | `aef9465` | **All photos now served from our own domain** instead of Unsplash (324 references). |
| 13:15 | `bc341dd` | **Accessible names added** to the icon-only social links, so screen readers no longer announce them as just "link". |
| 13:21 | `5a67c1e` | Nav bar lightened (first pass). |
| 13:37 | `81dce04` | **Nav bar lightened further.** The link text was made more opaque (0.72 → 0.92), which left room to lighten the bar (`#434a49` → `#5a6362`). The lowest measured contrast is 5.03:1; the accessibility minimum is 4.5:1. |
| 13:49 | `a2b3cf5` | **Width and height set on all 27 images**, as the audit asked. |
| 14:08 | `02f039b` | **Sitemap rebuilt:** an index file pointing to four sub-sitemaps, with `lastmod` taken from git. Pages are now listed in a single route file. |
| 14:12 | `59f3aeb` | Width and height set on the two app-download QR images (missed earlier). |
| 14:15 | `d583417` | **Company marked as a local business** in structured data, with address, phone and image. |
| 15:11 | `ae7e48e` | **Bootstrap CSS cut from 74 KB to 39 KB.** The site's total CSS dropped from 30.6 to 27.2 KiB as downloaded. |
| 16:20 | `4eea9fa` | **New `/blog` page**, hidden from search until the first post is published. Also fixed a page that had two conflicting robots tags. |
| 17:16 | `6d9eec5` | **The booking card no longer adds a second main heading (`<h1>`)** on service pages (this affected 133 pages). |

### Thursday 17 September 2026

| Time | Commit | Change |
|---|---|---|
| 02:17 | `31f62df` | **Unknown URLs now get a real 404 page.** `/about/` redirects to `/about`, and `/privacy` redirects to `/privacy-policy`. |
| 02:26 | `02feec1` | `/locations` lists all 8 services on every city card. |
| 02:26 | `da04366` | Sitemap `lastmod` dates refreshed. |
| 02:39 | `80b964e` | Every service on a city card now reads *"… in Mississauga"*. The "All areas" tag was removed. |


### Friday 3 October 2026 — service area narrowed to Mississauga

Firestore (`provinces/ON.cities`) had every city except Mississauga set to `disabled`, so `npm run check:cities` was already failing: the site was advertising 18 cities that could not be booked.

| Change | Detail |
|---|---|
| **Cities** | `cities.js` keeps Mississauga only. `SERVICE_AREA_LABEL` is now "Mississauga". The 18 retired slugs are kept in `RETIRED_CITY_SLUGS` purely so their pages can still be redirected. |
| **City pages folded in** | With one city, `/service/cleaning` and `/service/cleaning/mississauga` would be the same page competing for the same search. Each service now has ONE page, written around Mississauga. `CITY_ROUTES` is deliberately empty. |
| **90 retired URLs + the 5 `/mississauga` ones → 301** | All 95 redirect to their service page. Verified in the Firebase emulator before deploying. A 404 would have thrown away the links and ranking those indexed pages built. |
| **Pages: 141 → 46** | 6 core + 8 service + 30 neighbourhood + `/blog` + `/404`. The 6 Mississauga neighbourhoods are now the main local search surface. |
| **Copy** | Rewritten across 9 files — service intros and FAQs, the chat assistant's context, titles and descriptions. "N cities" phrasing removed, which would have rendered as "1 cities". |
| **Geo + structured data** | `geo.placename` and coordinates moved from Toronto to Mississauga; keywords retargeted; `areaServed` changed from 19 cities to Mississauga plus its 6 neighbourhoods on both the Organization and Service nodes. |
| **Reviews** | The six testimonials named Toronto, Brampton, Oakville, Markham and Whitby — cities no longer served. Now one per Mississauga neighbourhood. |
| **Deploy check** | The page-count check compared against a hardcoded floor of 100, which blocked this correct 46-page deploy. It now compares against the route manifest, so it is exact in both directions. It also fails if any retired city loses its redirect. |

**Deliberately left alone:** the registered address stays Guelph (confirmed by the owner), and "University of Toronto Mississauga" stays in the Erin Mills copy — it is a real local landmark, not a stale reference.

---

## 3. What is live now

**Pages**

| URL | Status |
|---|---|
| `/` | Updated title; 152-character description |
| `/about` | Rebuilt from the app's content |
| `/contact` | New; phone and email are tappable |
| `/locations` | New; 19 cities and 6 Mississauga neighbourhoods, 8 services on each card |
| `/blog` | New; empty and hidden from search until a post exists |
| `/services`, `/become-a-provider` | Descriptions shortened |
| `/service/:id` (8 pages) | Hub page for each service |
| `/service/:id/:city` (125 pages) | Pages for 5 services (handyman, painting, cleaning, car detailing, pet care) in each city and neighbourhood |
| Any unknown URL | 404 page, hidden from search |

**Redirects** (all permanent, 301)
- `http://` and the bare `prolper.com` address → `https://www.prolper.com`
- `/about/` → `/about` (the same applies to any URL ending in a slash)
- `/privacy` → `/privacy-policy`
- 12 cities no longer served (Richmond Hill, Newmarket, Aurora, Oshawa and others) → that service's main page

**Pages served without pre-rendering.** These load their content in the browser, so crawlers see little. They are not in the sitemap:
`/legal`, `/legal/*`, `/privacy-policy`, `/social`, `/app`, `/get-app`, `/book`, `/book/*`

---

## 4. Safety checks: what now stops a bad deploy

`scripts/check-dist.mjs` runs automatically before every `firebase deploy`, whoever runs it. The deploy is **refused** if any of these is true:

1. `dist/` has fewer than 100 pages, or any page skipped the pre-render step (the 11 Sept incident).
2. A sitemap URL has no matching page, or a pre-rendered page is missing from the sitemap.
3. A sitemap `lastmod` date is not a valid date.
4. A page left out of the sitemap is not marked `noindex`.
5. A page has more than one robots meta tag.
6. The app-shell rewrites in `firebase.json` don't match `APP_SHELL_ROUTES` in `src/data/routes.js`.
7. `firebase.json` contains a catch-all rewrite again.
8. `dist/404.html` is missing, or is not marked `noindex`.

The pre-render step itself fails the build if any page has the wrong canonical or `og:url`, more than one `<title>`, or a title that doesn't match its `og:title`.

---

## 5. How to…

**Build and deploy**
```
npm run build:prod
npx firebase deploy --only hosting
```
Never deploy after plain `npm run build`. It skips the pre-render step, and the safety check will refuse it.
If Firebase reports *"credentials are no longer valid"*, run `firebase login --reauth` first.

**Add a new page that search engines should index**
1. Create the page and add its route in `src/App.jsx` as a normal import. Don't use `lazy()`: a lazy page is captured as its loading placeholder instead of its content.
2. Add the path to `CORE_ROUTES` in `src/data/routes.js`.
Both the pre-render step and the sitemap read from that list, so the page can't end up in one and missing from the other.

**Add a page that loads its content in the browser (not pre-rendered)**
Add it to `APP_SHELL_ROUTES` in `src/data/routes.js` **and** to the `rewrites` list in `firebase.json`. If you miss either one, the page works in local dev but returns 404 in production, and the safety check will block the deploy.

**Publish the first blog post**
Add an entry to `POSTS` in `src/data/blog.js`; the expected fields are listed in that file. With a post in place, `/blog` becomes visible to search, is added to the sitemap, gets a footer link, and gets blog structured data.
Individual post pages (`/blog/:slug`) **don't exist yet**. First decide how posts will be written: Markdown files in the repo are recommended. Avoid Firestore, which is why the legal pages can't be indexed.

**Change the nav bar colour**
Measure the contrast on a *light* page first. On light-background pages, a bar lighter than about alpha 0.55 fails the accessibility minimum, whatever the link colour.

**Sitemap files show as changed after a build**
This is expected. `lastmod` comes from the latest commit, so commit the regenerated `public/sitemap*.xml` files along with your change.

---

## 6. Still open

| # | Item | Owner | Notes |
|---|---|---|---|
| 1 | **Google Business Profile**: category (currently "Software company"), hours, description, service areas | Prolper / MindHawks | Largest remaining local-search item. No code involved. |
| 2 | **Remove the GA4 tag from the GTM container** `GTM-NTVN7V6K` | MindHawks | GA4 is loaded twice, costing 569 KB on every page view. Only one page_view is recorded, so the data is fine. The site's 29 custom events depend on the GA4 snippet in `index.html`, so keep that one. |
| 3 | **Search Console sitemap** still reads "Couldn't fetch" | Prolper | The file checks out as valid. Test it with URL Inspection → Test live URL. If nothing changes after a week, report it to Google. |
| 4 | Check **Security & Manual Actions** in Search Console | Prolper | If there is no manual action, the disavow item can likely be closed. |
| 5 | **Per-city keyword and search-volume data** | MindHawks | Needed before tailoring each city page to real search demand. |
| 6 | **Backlink list and disavow file** | MindHawks | They have the tool data; the report did not include the domains. |
| 7 | **Blog content** and posting schedule | MindHawks | The page is ready. Individual post pages need an authoring decision first. |
| 8 | ~~**Team page**~~ | Prolper | **Decided 16 Sept: not building it.** Trust on a marketplace comes from pro ratings, not a staff page. |
| 9 | **Phone number in the header** (tap to call) | Dev | Ready to build; the number is (226) 971-2195. |
| 10 | **Pre-render `/legal/*` and `/privacy-policy`** | Dev | Their content comes from Firestore at runtime, so crawlers see nothing. It needs to be moved into the build. |
| 11 | **Per-page CSS on the homepage** (~58 KB unused) | Dev | Optional. Could cause a brief flash of unstyled content when navigating within the site. |
| 12 | **City pages for CPA, Tutor, Fitness Coach** (75 pages) | Decision | Risks thin content. Build them only with MindHawks' keyword data. |
| 13 | **Merge `v3` into `main`** | Prolper | All of this work is on `v3` only. |
| 14 | **App Check reCAPTCHA v3 secret** in the Firebase Console | Prolper | Live test showed a 403 on the token exchange and a 401 from Gemini, so the chat currently gives only its built-in FAQ answers. |
| 15 | **`/faq` page** | Dev | The answers already exist in `src/data/faqAnswers.js`. Only the route and `FAQPage` structured data are missing. |
| 16 | **Service thumbnails are about 10× too big** | Dev | The 8 `public/svc-*.webp` files total 544 KB but render in a 74 px box on `/services`. Re-exported at 160 px wide (2× for retina) they would be roughly 40 KB, with no visible change. Use new filenames when replacing them (lesson in section 7). |
| 17 | **Are the homepage testimonials real customers?** | Prolper | The six reviews use stock photos, and one photo appears as "Sarah M., Mississauga" on the homepage and as "Priya S., Pet Groomer" on `/become-a-provider`. Until this is confirmed, `aggregateRating` stays out of the structured data on purpose. |
| 18 | **"Background checked" wording** in MindHawks' draft Business Profile copy | Prolper | Appears five times, including the public description. Confirm what provider screening covers; if it is ID and credential checks, the word is "verified". |
| 19 | **Check for an existing Prolper Business Profile** before one is created | MindHawks | A duplicate listing splits reviews and is hard to undo. |
| 20 | **Mobile Lighthouse run in an incognito window** | Prolper | The 16 Sept runs warned about stored IndexedDB data and possibly incomplete results. A cold run is what an auditor will see. |

**Decisions recorded 16 Sept** (sent to MindHawks in the audit response, `~/Desktop/Prolper/Prolper-Audit-Response.pdf`)
- **Team page:** not building it.
- **Design proposals that lengthen the homepage** (extra services and locations sections, wider section spacing): not proceeding. `/services` is one tap from the hero ("View all services") and `/locations` is in the footer ("Service areas"), so the sections would add scrolling without adding reach.
- **Disavow file:** on hold until MindHawks send the per-domain backlink data.

**Closed audit items:** page speed · meta title and description · About page · Contact page · Locations page · Services page (already existed) · llms.txt · accessibility · image dimensions · heading order and one `<h1>` per page · unused CSS · blog page (awaiting posts) · local-business structured data · Search Console verification · sitemap submitted

---

## 7. Lessons from this work

Things that went wrong, or nearly did, and what to do instead. Each one happened during this work.

**Check what already exists before adding structured data.**
The first attempt at the local-business markup created a new company entity (`#business`) in a separate file. `index.html` already had a complete one (`#organization`) on every page, so the site would have described Prolper as two different companies. The actual fix was four added properties on the existing node, typed as both `Organization` and `LocalBusiness`. Before adding schema, look at what the *built* page already contains:
```
grep -o '"@type": *"[A-Za-z]*"' dist/index.html
```

**Measure what the audit measures, not something that sounds like it.**
"36 of 40 buttons have no `aria-label`" looked like a large accessibility gap. It wasn't: a button with visible text is already named by that text. The real gap was 8 icon-only social links. Count elements with *no accessible name at all* (no text, no label, no `alt`), not elements missing one particular attribute.

**Only compare Lighthouse runs taken the same way.**
The audit's 55 was mobile with slow-4G throttling. Desktop scores run higher and use stricter thresholds: a 1.0 s First Contentful Paint shows amber on desktop and green on mobile. Stored site data (Firebase uses IndexedDB) also flatters repeat visits, which is why Lighthouse suggests incognito. Record the device, window type and date next to every score.

**Confirm "is it live" by fetching the live site.**
Commit and deploy times don't tell you what production serves. Fetch it with a cache-buster and look for something only the new code contains:
```
curl -s "https://www.prolper.com/?v=$(date +%s)" | grep -c LocalBusiness
```
Two traps seen here: checking before a deploy had gone out, and searching the homepage for something that only exists on `/services`.

**Reusable components shouldn't hardcode `<h1>`.**
The booking flow is the whole page on `/book` and a card inside service pages. A hardcoded `<h1>` was right in one place and wrong on 133 pages. It now takes the heading level from its `variant` prop. Any component used both as a page and inside a page needs the same treatment.

**This repo's ESLint doesn't count JSX as using a variable.**
`eslint-plugin-react` isn't installed. The config exempts capitalised *variables* (`varsIgnorePattern: '^[A-Z_]'`) but not destructured *parameters*, so `function X({ as: Heading })` fails lint while `const Heading = as;` passes.

**Width and height on an image give its shape, not its size.**
CSS still decides how big an image renders. The attributes let the browser reserve the right shape before the stylesheet arrives. Use the file's real dimensions, read from the file itself, which is why the service photos differ from each other. While you're there, compare file size with rendered size: that is how item 16 was found.

**Files in `public/` are cached for a year and never re-checked.**
`firebase.json` serves images with `max-age=31536000, immutable`, and files in `public/` keep their names, unlike `src/assets/`, which Vite renames whenever the content changes. Replace `svc-handyman.webp` in place and returning visitors keep the old image for a year. Give the new file a new name.

**Line endings are mixed in this repo.**
Rewriting a CRLF file with a tool that writes LF turns a three-line change into a whole-file diff. Check first:
```
grep -c $'\r' <file>
```
