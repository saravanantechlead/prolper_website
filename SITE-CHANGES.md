# Prolper Website — Changes & Timeline

A running record of what changed on www.prolper.com, when, and why — plus what is still open and who owns it. Written to keep the SEO audit follow-up on track.

- **Branch:** `v3` (pushed to `origin/v3`). **18 December 2026: `main` was fast-forwarded to `v3`**, so both now point at the same commit and a fresh clone lands on the real site.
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

### Monday 1 December 2026 — the site follows the services manifest

The 3 October cities problem again, one field over. `services/services_manifest` in Firestore is what the apps and the admin panel treat as the truth about which services can be booked. The website never read it: every service page, sitemap entry, hero-search route and booking funnel is generated from the static `SERVICES` list in `src/data/siteContent.js`, which is deliberate — those pages are pre-rendered and carry hand-written copy and FAQs the manifest does not hold. Nothing connected the two, so they drifted and nobody was told.

| Change | Detail |
|---|---|
| **New check** | `scripts/check-services.mjs`, modelled on `check-cities.mjs`. Added to `build:prod` and available as `npm run check:services`. |
| **Fails the build** | A service on the website that is missing from the manifest, or present but `enabled: false` — the case where a page ranks and then refuses the booking. Also a service whose landing page has no `RICH` entry, because `SERVICE_CONTENT` falls back silently and would ship a page with no "what's included" and no FAQs. |
| **Warns only** | A service enabled in the manifest with no page on the website, and a title that differs between the two. Neither can be auto-fixed: a landing page needs copy written first. |
| **Covers the hero search too** | `serviceSearch.js` is a third surface keyed to service ids and drifts on its own. The check fails on an alias block for a service no longer in `SERVICES`, on an `AUTOTYPE_QUERIES` phrase that resolves to nothing (the typewriter animating an offer the site cannot keep), and on a `NOT_OFFERED` term naming a service the manifest has since enabled. |

**What it found on its first run — unresolved, see section 6.** Only four services are enabled in the manifest: **handyman, painting, cleaning, pest-control**. The website markets eight. Five of them — **car detailing, pet care, CPA services, tutor, fitness coach** — are disabled and cannot be booked, and **pest control** is bookable but absent from the site. `npm run build:prod` therefore fails until this is settled, which is the check doing its job, but it does block deploys.

It also caught a contradiction nobody would have found by reading either file alone: `NOT_OFFERED` in `serviceSearch.js` lists `"pest control"`, added when we genuinely did not sell it. The manifest has since enabled it. Because `NOT_OFFERED` is checked before the alias scan and beats every alias, `matchServices("pest control")` returns **no match** — the single service we newly sell is the one the hero search refuses to find. Verified directly against the matcher, not inferred.

Five of the eight `AUTOTYPE_QUERIES` phrases — "detail my car", "groom my dog", "tax filing help", "math tutor for my kid", "personal trainer" — resolve only to disabled services. They still pass the check today because those services remain in `SERVICES`; the moment they are removed, the check fails until the phrases are replaced. That is the intended order: the animation cannot be left advertising work that no longer has a page.

**Disabled services now degrade instead of lying.** The decision was to keep every page — deleting them would throw away search positions that are slow and expensive to win back — and close only the booking funnel. A service the manifest has disabled now renders as "coming soon" across four surfaces:

| Surface | Enabled | Disabled |
|---|---|---|
| `/services` card | "Book now" | "Read more", muted image, "Coming soon" pill |
| `/service/:id` hero | Booking form | "Not yet taking bookings" + links to what *is* open |
| `/service/:id` final CTA | "Ready to book X?" | "X is coming to Mississauga", book button removed |
| Hero search | Normal result | Listed below bookable ones, tagged "Coming soon" |
| Booking flow picker | Listed | Omitted — `/book/:id` for a disabled service falls back to the picker rather than dead-ending |

The hero's typewriter phrases and its popular chips are now filtered through the manifest too, so the animation stops advertising work nobody can book. If a disable ever emptied either list, the originals are kept rather than animating a blank placeholder.

**How the state reaches a pre-rendered page.** `scripts/gen-service-status.mjs` runs in `build:prod` and writes `src/data/serviceStatus.generated.js`, a baked list of enabled ids, so the static HTML is already correct — verified against the build output, not assumed: `/service/pet-care.html` ships "Not yet taking bookings" and `/service/handyman.html` ships "Ready to book Handyman?", with no client-side swap. `useServiceStatus()` then corrects it live in the browser if the manifest changed since the build. A failed Firestore read falls back to the baked list rather than to "nothing is bookable", so an outage cannot close the funnel. The generator refuses to write an empty list for the same reason.

**SEO is untouched.** `/service/pet-care` still returns `index, follow`, still carries its intro, "what's included" and FAQs, and is still in `sitemap-services.xml` and `sitemap-areas.xml`. `check-dist.mjs` passes: 46 pages, 44 sitemap URLs, all matched.

**Coming soon moved out of the grid (2 December).** First pass put a "Coming soon" badge on the disabled services' cards, inline among the bookable ones. That still let five of eight cards advertise work nobody can book, so the grid now holds only bookable services and the rest sit in a small highlighted panel below it — one compact chip each, no thumbnail, under a small "Coming soon" pill. That pill is the panel's `<h2>`: the heading and the explanatory sentence that first sat above the chips were noise over five service names, so they came out and the pill carries the structure. Their pages, copy, FAQs, indexing and sitemap entries are unchanged; only their prominence on `/services` is. `/services` ships 3 grid cards and 5 chips, with no inline badges left.

Worth knowing: both the grid and the panel are buttons, so `/services` contributes no crawlable `href` to any service page — that is pre-existing, not new. The service pages' internal links come from `/locations`, the 30 area pages and the sibling cross-links on each service page, which is why the coming-soon pages still have healthy inbound linking.

**Pest Control shipped (2 December).** It had been enabled in the manifest and completely absent from the website — bookable in the apps, unmentioned here, and `NOT_OFFERED` actively blocked the term so searching "pest control" on our own site returned "we don't offer that". It now has a grid card, a landing page with six FAQs, a full alias set (ants, roaches, mice, wasps, bed bugs, termites, fleas), a hero phrase, and six neighbourhood pages. `"pest control"` and `"exterminator"` came out of `NOT_OFFERED` in the same commit as the page, never before it.

Added to `LOCAL_SERVICE_IDS` so it gets area pages like the rest. Two services already on that list (car-detailing, pet-care) are not bookable, so it would have been strange for one we can fulfil to be left off. Site went 46 → 53 pre-rendered routes, 44 → 51 sitemap URLs.

The photo came from Unsplash and was self-hosted the same way as the rest (see `aef9465`): downloaded, resized to 800×533 to match the set, `cwebp -q 80`, 64 KB. Remember `public/` is served `immutable` for a year — replacing it later needs a new filename, not an overwrite.

**`check-services.mjs` was re-tuned to match.** A disabled service is now a warning, not a build failure — it is a handled state. What still fails the build: a service on the site that is missing from the manifest entirely, a landing page with no `RICH` copy, an alias block for a service no longer in `SERVICES`, an autotype phrase matching nothing at all, and `NOT_OFFERED` naming a service that is both enabled *and* has a page. That last one is deliberately conditional — see item 23.

### Thursday 18 December 2026 — wind-down: branch and handover

No change to the site itself. Prolper was wound down, and this commit is about leaving the repository in a state someone can pick up cold.

| Change | Detail |
|---|---|
| **`main` moved** | `main` was 58 commits behind and last touched 24 July 2026, so anyone cloning this repo landed on the pre-SEO site. Fast-forwarded to `v3`; nothing was overwritten. `v3` still exists and points at the same commit. |
| **`HANDOVER.md` added** | A system-wide handover note, identical in all four Prolper repos. Covers the Firebase projects, the two-repos-one-project deploy trap, the Cloud Run 20-container cap, which Firestore documents behave like code, and the open security debt. |

The website-specific traps it repeats, because they cost time to rediscover: `serviceStatus.generated.js` is baked at build time so a manifest change does not reach pre-rendered HTML until `npm run gen:service-status` runs; the icon-font checker reads `bi-` tokens inside comments; `public/` is served `immutable` for a year; and the hardcoded `SERVICES` list in `siteContent.js` still overclaims the catalogue (item in section 6).

---

### Friday 25 December 2026 — cleaning only, and a new contact number

Two unrelated changes, shipped together.

**Prolper now sells Cleaning and nothing else.** Requested by Shirish: *"remove
anything else apart from cleaning from the website."* The eight other trades —
handyman, painting, pest control, car detailing, pet care, CPA services, tutor,
fitness coach — are gone from the site, not switched off.

| Change | Detail |
|---|---|
| **`SERVICES` narrowed to one** | `siteContent.js` went from nine entries to Cleaning. `SERVICE_CONTENT`, `ALL_SERVICE_IDS` and `relatedServices()` all derive from it, so this one line is most of the switch. |
| **`RICH` content deleted** | The eight per-service landing blocks in `services.js` (intro, what's included, FAQs) were removed. They were already unreachable — `SERVICE_CONTENT` iterates `SERVICES` — but a file that still holds a full Handyman page invites someone to re-add the service by accident. |
| **Routes fell from ~100 to 15** | `ALL_ROUTES` is derived, so the sitemap, `llms.txt` and the pre-render list all shrank on their own. Verified: zero routes name a withdrawn service. |
| **Per-area pages: 36 → 6** | `LOCAL_SERVICE_IDS` in `neighborhoods.js` is now `["cleaning"]`. Each id there is six neighbourhood URLs. |
| **16 new 301s** | `/service/<withdrawn>` and `/service/<withdrawn>/**` → `/services`, in `firebase.json`. Without these, roughly 70 indexed URLs would have started returning the 404 page on the next deploy. |
| **Search box retrained** | Aliases for the withdrawn trades deleted; the trades added to `NOT_OFFERED` so the answer is an explicit "we no longer offer painting" rather than a silent "no match". `AUTOTYPE_QUERIES` replaced with six cleaning phrases — every one verified to resolve. |
| **Floor care added** | `polish`, `wax`, `buffing`, `strip and wax`, `tile and grout` are now Cleaning aliases, and deliberately kept OUT of `NOT_OFFERED`: they are commercial cleaning jobs. `coach` is out for the same reason — a coach house is a property type here. |
| **Property types** | `rental property`, `turnover`, `commercial space` aliased, to match the five options now on the app's home screen (condo/apartment, house, rental property, office, commercial space). |
| **Chat assistant** | Its service list is built from `ALL_SERVICE_IDS`, so it corrected itself. Its hardcoded prose did not: the "Prolper does NOT do…" rule now names the eight, and says *no longer* rather than *not yet* — they were bookable before, and a returning customer will know. |
| **Copy** | Home, ExploreServices, Locations and AppDownload meta and body text; `PlatformSection`, `GetAppSection`, `ServiceSearch` popular chips, `BookingFlow` detail hints. |
| **Testimonials** | Four of the six homepage reviews were **removed, not reworded**: their quoted text named a trade (flat-pack wardrobes, a painter, a dog groom, a vetted detailer). Retargeting a sentence attributed to a named customer invents a testimonial that person never gave. The two left describe the platform, so only a service label changed. On `/become-a-provider` the reverse applied — every quote there is about ads, payment and scheduling, so only the `trade` labels changed. **Two homepage reviews is thin; replace with real cleaning reviews.** See item 17. |

**`serviceStatus.generated.js` was stale, and this is the proof the generator
matters.** It still listed `cleaning, handyman, painting, pest-control` from 1
December. `check-services.mjs` reports the live manifest has **139 services, 1
enabled** — the backend had already been cleaning-only for some time, and only
the build-time snapshot disagreed. Regenerated.

**The contact number changed to (647) 460-0115**, from (226) 971-2195.

It was in five places behind a code comment reading *"if one changes, change
all three"* — and there were four, not three. The comment is now a module:
`src/data/contact.js` is the single source, `Contact.jsx` and
`ContactSection.jsx` import from it (ContactSection could not import from
Contact.jsx — Contact.jsx renders it, so the import would be circular), and the
two Organization schema blocks in `index.html`, which cannot import a JS
constant, are checked by a new `npm run check:contact` wired into
`build:prod`. It also fails on the retired number appearing anywhere in
`index.html`, so an old branch cannot quietly reintroduce it.

**The sitemaps' `lastmod` dates were regenerated** to 25 December. The URL set
itself did not change — it was already correct from the narrowing commit — but
the content behind those URLs did, and `lastmod` is how a crawler is told so.

**The narrowing was incomplete, and the live site proved it.** Checking
www.prolper.com after the deploy found it still advertising eight withdrawn
trades. Four static places never derived from `SERVICES` and nothing read them:

| Place | What it said |
|---|---|
| `index.html` `<title>` | "Book Local Pros in Mississauga \| **Handyman, Cleaning, Painting**" |
| `index.html` `og:description` | "handyman, cleaning, painting, pet care and more" |
| `index.html` `keywords` meta | nine withdrawn trades plus their long-tail terms |
| `index.html` `hasOfferCatalog` | eight schema.org Offers, one of them Cleaning |
| `public/site.webmanifest` | "Handyman, cleaning, painting, pet care, tutoring and more" |

The title is the worst of these — it is what Google shows in results. The
manifest description is what a visitor sees when installing the site as an app.

The offer catalog now lists the five property types from the app home screen
(condo/apartment, house, rental, office, commercial) rather than a single bare
"Cleaning".

`scripts/check-contact.mjs` now fails the build on any withdrawn trade appearing
in `index.html` or `site.webmanifest`, negative-tested in both directions. It
deliberately does **not** check the JS bundle: `serviceSearch.js` and
`faqAnswers.js` must name those trades so search can answer "we no longer offer
handyman" rather than drawing a blank. Finding the words in `dist/assets` is
correct; finding them in a static file is not.

**`HANDOVER.md` was substantially revised** the same day, in all four repos at
once (it is one file, kept byte-identical). It had said the top-level dispatcher
was parked and not in production, and that the customer app could not be
force-updated; both had stopped being true. It now also carries the measured
Cloud Run quota behaviour, the `cpu < 1` concurrency trap, the compile-time
Places key hazard, and a "if it is broken right now" section. No credential
values appear in it, deliberately.

---

### Tuesday 30 December 2026 — hero copy, and the email comes off the site

**The hero headline now names the service.** It read *"Find your Pro Helper,
booked when you need it."* and now reads *"Find your local cleaner, booked when
you need it."* Requested by Shirish, who had offered a choice on 25 December —
*"the hero section too be on cleaner or leave it as is"* — and then settled it:
*"Everything would be just cleaning related on website, apps, play store and
iOS."*

One line, deliberately. The search box below it was already cleaning-only
(`POPULAR` and `AUTOTYPE_QUERIES` were retrained on 25 December), so the
headline was the last generic thing in the hero. "Pro Helper" survives where it
is a proper noun — the *Pro Helper Terms of Use* is a contract title and is not
copy.

**The email address was removed from the website.** Shirish: *"in place of
email (contact us), just the form to be submitted."* It was in six places, and
only two of them were the ones anybody would have thought of:

| Place | Was | Now |
|---|---|---|
| `Contact.jsx` | "Email us" card, `mailto:` | "Message us → Use the form below", anchors to the form |
| `ContactSection.jsx` | an email row in the details list | row removed; phone and location remain |
| `Privacy.jsx` footer | `contact@prolper.com` link | `Contact us` → `/contact` |
| `LegalPage.jsx` footer | `contact@prolper.com` link | `Contact us` → `/contact` |
| `index.html` Organization schema | `"email"` property | removed |
| `index.html` ContactPoint schema | `"email"` property | removed |

The two legal-page footers were **not** simply deleted. A privacy policy with
no route to a human is an app-store review risk, so both now link to
`/contact`, which is the form. The policy body never carried a contact clause —
checked before touching it.

`EMAIL` is gone from `src/data/contact.js` rather than left exported and
unused. A dead constant labelled "do not use" is still an invitation; the
comment that replaces it says where written enquiries go instead.

**`check-contact.mjs` inverted its email rule.** It used to assert that every
`"email"` in `index.html` matched `contact.js`. There is no longer a constant
to match, so any occurrence — plus any `mailto:` and any literal
`contact@prolper.com` — now fails the build. Negative-tested in both
directions: planting the property back produced two failures, restoring it
passed.

This is the 25 December lesson applied without being bitten first. The schema
blocks are exactly the kind of static, non-derived content that outlived the
cleaning narrowing by a whole deploy. Removing the visible email and leaving a
machine-readable one would have been the same mistake in a new place.

**Not done, and it matters:** nothing notifies anyone when the form is
submitted. See item 25.

**`prolper.com` was found broken, and the apex is now a redirect.** The bare
domain had been failing to open in any browser; `www.prolper.com` was fine
throughout. Not an outage — a certificate-name mismatch. Firebase Hosting on
`prolper-apps` had exactly one custom domain registered, `www.prolper.com`,
while DNS still pointed the apex at Firebase's `199.36.158.100`. Requests
arrived, no site claimed the hostname, and Firebase answered with its fallback
`CN=firebaseapp.com` certificate.

The cause was a leftover from a project that no longer exists. The apex's
ownership record still read `hosting-site=prolper-client` — a site in the old
staging project `quickfindapp-eaae2`, which is gone (`prolper-client.web.app`
returns 404). When the site moved to `prolper-apps`, only `www` came across.
How long it had been broken cannot be established; nothing queryable records
when that staging project was deleted.

`prolper.com` was registered on `prolper-apps` as a **redirect-only** custom
domain (`redirectTarget: www.prolper.com`) rather than a second serving domain,
because the whole site is www-canonical — all 16 sitemap URLs, every `og:url`
and every canonical tag — and serving both hostnames would split the ranking.

**It is not fixed yet.** Firebase reports `OWNERSHIP_MISSING` until one TXT
record changes at GoDaddy, on host `@`: remove `hosting-site=prolper-client`,
add `hosting-site=prolper-apps`. The `A` record is already correct. See item 26
and `HANDOVER.md` §9.

---

## 3. What is live now

**Pages**

| URL | Status |
|---|---|
| `/` | Updated title; 152-character description |
| `/about` | Rebuilt from the app's content |
| `/contact` | New; the phone is tappable. Written enquiries go through the form — the email was removed 30 Dec 2026 |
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

Two further checks run earlier, in `npm run build:prod`, and read Firestore rather than `dist/`:

- `scripts/check-cities.mjs` — `cities.js` against `provinces/ON`.
- `scripts/gen-service-status.mjs` — bakes the enabled-service list into `src/data/serviceStatus.generated.js` so pre-rendered pages carry the right state. Refuses to write an empty list.
- `scripts/check-services.mjs` — the `SERVICES` list, the `RICH` copy and the hero-search data against `services/services_manifest`. Added 1 December 2026; passes, with warnings for the open items in section 6.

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
| 9 | **Phone number in the header** (tap to call) | Dev | Ready to build. The number is **(647) 460-0115** as of 25 Dec 2026 — import it from `src/data/contact.js`, never retype it. |
| 10 | **Pre-render `/legal/*` and `/privacy-policy`** | Dev | Their content comes from Firestore at runtime, so crawlers see nothing. It needs to be moved into the build. |
| 11 | **Per-page CSS on the homepage** (~58 KB unused) | Dev | Optional. Could cause a brief flash of unstyled content when navigating within the site. |
| 12 | ~~**City pages for CPA, Tutor, Fitness Coach**~~ | — | **Closed 25 Dec 2026.** Those three services no longer exist on the site. |
| 13 | **Merge `v3` into `main`** | Prolper | All of this work is on `v3` only. |
| 14 | **App Check reCAPTCHA v3 secret** in the Firebase Console | Prolper | Live test showed a 403 on the token exchange and a 401 from Gemini, so the chat currently gives only its built-in FAQ answers. |
| 15 | **`/faq` page** | Dev | The answers already exist in `src/data/faqAnswers.js`. Only the route and `FAQPage` structured data are missing. |
| 16 | **Service thumbnails are about 10× too big** | Dev | The 8 `public/svc-*.webp` files total 544 KB but render in a 74 px box on `/services`. Re-exported at 160 px wide (2× for retina) they would be roughly 40 KB, with no visible change. Use new filenames when replacing them (lesson in section 7). |
| 17 | **Are the homepage testimonials real customers?** | Prolper | **More urgent since 25 Dec 2026.** Four of the six were removed with the cleaning-only narrowing, leaving two. They use stock photos, and one photo appears as "Sarah M., Mississauga" on the homepage and again on `/become-a-provider`. Until this is confirmed, `aggregateRating` stays out of the structured data on purpose. Two generic reviews is thin — real cleaning reviews are needed before relaunch. |
| 18 | **"Background checked" wording** in MindHawks' draft Business Profile copy | Prolper | Appears five times, including the public description. Confirm what provider screening covers; if it is ID and credential checks, the word is "verified". |
| 19 | **Check for an existing Prolper Business Profile** before one is created | MindHawks | A duplicate listing splits reviews and is hard to undo. |
| 20 | **Mobile Lighthouse run in an incognito window** | Prolper | The 16 Sept runs warned about stored IndexedDB data and possibly incomplete results. A cold run is what an auditor will see. |
| 21 | ~~**5 of the 8 services on the site cannot be booked**~~ | — | **Closed 25 Dec 2026** by the cleaning-only narrowing. The site now offers exactly what the manifest enables: one service. |
| 22 | ~~**Pest Control is bookable but has no page**~~ | — | **Closed 25 Dec 2026.** Pest Control was withdrawn; it is in `NOT_OFFERED` again. |
| 23 | ~~**`NOT_OFFERED` blocks the one service we do sell**~~ | — | **Closed 25 Dec 2026.** `"pest control"` belongs in `NOT_OFFERED` again now that nothing routes it. The rule that settles both directions is written at the list: add on withdrawal, remove on launch, never the other way round. |
| 25 | **Nothing is notified when the contact form is submitted** | Dev | **Opened 30 Dec 2026, and now the only written channel.** `ContactSection` writes to the `contacts` collection; the admin panel reads it (`liveSources.ts:155`) and `adminStatsTopLevel` indexes it — but there is no trigger, so an enquiry is seen only if somebody opens the admin panel and looks. Newsletter signups *do* get one (`onNewsletterSubscribed` queues into the `mail` collection for the Trigger Email extension); contacts never did. It mattered less while the email was on the site. It is a ~40-line `onDocumentCreated("contacts/{id}")` copied from that pattern, and it needs a functions deploy. |
| 26 | **`prolper.com` does not open; only `www.prolper.com` works** | Prolper (registrar access) | **Opened 30 Dec 2026. User-facing and live.** The apex is registered on `prolper-apps` as a redirect to `www`, but provisioning is blocked on one DNS change at GoDaddy, host `@`: **remove** `hosting-site=prolper-client` (claims the apex for a deleted staging site), **add** `hosting-site=prolper-apps`. Leave the `A` record alone. Done when the Hosting API reports `ownershipState: OWNERSHIP_ACTIVE` and `cert.state: CERT_ACTIVE`; until then the ACME challenge 404s, which is expected. Commands in `HANDOVER.md` §9. |
| 24 | ~~**Only 3 hero phrases are live**~~ | — | **Closed 25 Dec 2026.** `AUTOTYPE_QUERIES` is six cleaning phrases, each verified to resolve against `matchServices()`. |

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

**The icon font is subsetted, and the checker reads comments too.**
`gen-icon-css.mjs` scans `src/` for `bi-*` tokens and fails the build if one is missing from `public/fonts/bootstrap-icons.subset.json`, because a glyph outside the subset renders as a blank box. Two things followed from that during this work. A new "coming soon" icon failed the build, and the fix was to pick a glyph already in the subset rather than regenerate the font. Then the *comment* explaining that choice failed the build on its own, because it named the missing glyph and the scanner matches any `bi-` token, comments included. Check the subset before reaching for a new icon:
```
grep -o 'bi-[a-z0-9-]*' src/styles/icons.generated.css | sort -u
```

**Line endings are mixed in this repo.**
Rewriting a CRLF file with a tool that writes LF turns a three-line change into a whole-file diff. Check first:
```
grep -c $'\r' <file>
```

**A comment is not a constraint.**
The phone number lived in five places behind a comment saying *"if one changes,
change all three"* — and there were four, not three. It was right when written
and wrong by the time it mattered. Two of the copies became real imports; the
one that genuinely cannot import (static HTML) got a build check instead.
Where a duplicate is unavoidable, the guard is a script, not a sentence.

**Derived lists do the work; hardcoded prose does not.**
Narrowing `SERVICES` to one entry automatically fixed the category grid, the
sitemap, the pre-render list, `llms.txt`, the related-services links and the
chat assistant's service list — all of them derive from it. What it did not
touch was every sentence a human had typed: meta descriptions, hero chips,
section leads, the assistant's own rules. After a change like this, grep for
the old names rather than trusting the data layer to have covered it.

**Withdrawing a service is not the same as never having offered it.**
"We don't offer painting yet" is wrong for something that was bookable last
month, and a returning customer notices. Both the search box and the chat
assistant now distinguish the two cases explicitly.

**Don't reword a testimonial to fit a new business.**
Four homepage reviews named a trade we no longer sell. Rewriting "the painter I
picked" into "the cleaner I picked" would have invented a sentence a named
person never said. They were removed. The provider quotes on
`/become-a-provider` were kept because every one of them is about the platform —
ads, payment, scheduling, ratings — and only the trade labels had to change.
The test is whether the quoted words change, not whether the label does.

**Deleting a service deletes its URLs, and Google already has them.**
Eight services across service, city and neighbourhood tiers was roughly 70
indexed URLs. The data change silently stops generating them; nothing warns
that they are about to start 404ing. The 301s are part of the same change, not
a follow-up.

**`serviceStatus.generated.js` drifts silently.**
It was three weeks stale and listed four enabled services when the manifest had
one. Nothing breaks visibly — pre-rendered pages just describe a catalogue that
no longer exists. `npm run gen:service-status` is in `build:prod`, so a real
production build fixes it; a plain `vite build` does not.

**A working `www` hides a broken apex.**
Every check this repo makes — `check-dist.mjs`, `check-contact.mjs`, the
canonical and `og:url` assertions, and every manual "is it live" fetch — uses
`https://www.prolper.com`, because that is what the site declares itself to be.
All of them passed while the domain most people actually type would not open at
all. Being rigorously www-canonical is correct for SEO and it is exactly what
made the apex invisible. Fetch the bare domain too, and check the certificate
subject rather than just the status code: a fallback cert fails TLS before any
HTTP status exists to look at.
