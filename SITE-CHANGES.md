# Prolper Website — Changes & Timeline

A running record of what changed on www.prolper.com, when, and why — plus what is still open and who owns it. Written to keep the SEO audit follow-up on track.

- **Branch:** `v3` (pushed to `origin/v3`). `main` has **not** been updated with any of this yet.
- **Hosting:** Firebase Hosting, project `prolper-apps`
- **Period covered:** 11 – 17 September 2026
- **Times** are IST (UTC+05:30), taken from the git history.
- **Starting point:** commit `9e21f94` ("Add the GTM container to the site")
- **Trigger:** the MindHawks *SEO and Google Business Profile Audit Report*, dated 8 September 2026

---

## 1. At a glance

| Area | Before (audit, 8 Sept) | Now |
|---|---|---|
| Lighthouse Performance | 55 | 99 on 11 Sept; 90 on 16 Sept (see note) |
| First Contentful Paint | 10.9 s | 0.4 s |
| Largest Contentful Paint | 17.5 s | 0.8 s |
| Total Blocking Time | 310 ms | 0 ms |
| Page weight | 7,192 KiB | ~680 KiB |
| Accessibility | 91 | 100 |
| Pre-rendered pages | none linked for About; 136 total | 141 |
| Sitemap | one file, 136 URLs, no `lastmod` | index + 4 files, 139 URLs, real `lastmod` |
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
| 8 | **Team page** | Prolper | Needs real names, roles and photos. Recommendation: skip it, because trust on a marketplace comes from pro ratings. |
| 9 | **Phone number in the header** (tap to call) | Dev | Ready to build; the number is (226) 971-2195. |
| 10 | **Pre-render `/legal/*` and `/privacy-policy`** | Dev | Their content comes from Firestore at runtime, so crawlers see nothing. It needs to be moved into the build. |
| 11 | **Per-page CSS on the homepage** (~58 KB unused) | Dev | Optional. Could cause a brief flash of unstyled content when navigating within the site. |
| 12 | **City pages for CPA, Tutor, Fitness Coach** (75 pages) | Decision | Risks thin content. Build them only with MindHawks' keyword data. |
| 13 | **Merge `v3` into `main`** | Prolper | All of this work is on `v3` only. |
| 14 | **App Check reCAPTCHA v3 secret** in the Firebase Console | Prolper | Live test showed a 403 on the token exchange and a 401 from Gemini, so the chat currently gives only its built-in FAQ answers. |

**Closed audit items:** page speed · meta title and description · About page · Contact page · Locations page · Services page (already existed) · llms.txt · accessibility · image dimensions · Search Console verification · sitemap submitted
