# Prolper — handover

Written 18 December 2026, as the product was wound down.

This file is identical in all four Prolper repositories. It records what the
code cannot tell you: which repo is which, what is actually deployed, which
Firestore documents behave like code, and which traps will bite someone who
picks this up cold. Everything here was verified against the repos on
18 December 2026 unless it says otherwise. **Live state was NOT re-verified on
that date** — the Google Cloud credentials had expired and were not renewed, so
anything described as "deployed" or "live" is last-known state from early
December. Check before trusting it.

---

## 1. The four repositories

All four live under `github.com/saravanantechlead`. **These are a personal
account, not a company organisation.** If the company is meant to keep this
code, ownership has to be transferred; that was not done.

| Repo | What it is | Stack |
|---|---|---|
| `prolper_business_app` | Provider app **and all the main Cloud Functions** | Flutter + TypeScript |
| `prolper_customer_app` | Customer app | Flutter |
| `prolper_website` | Marketing site and web booking | React + Vite |
| `admin-panel` | Internal admin panel + its own Cloud Functions | Next.js + TypeScript |

On 18 December 2026 `main` in every repo was moved to the current code.
Before that, `main` was months stale in three of them and would have misled
anyone who cloned the repo.

**`prolper_business_app` has a discontinuity.** Its `main` and `optimised-build`
branches had **no common ancestor** — the repo was re-initialised on 23 March
2026 and the first version's history was orphaned. `main` was force-moved to the
real code. The original 17 commits (Dec 2025 – Feb 2026) are preserved on the
branch **`legacy-main-pre-march-2026`**, tip `7d77299`. Do not delete it; it is
the only copy of the first version of the app.

Working branches still exist and point at the same commits as `main`:
`optimised-build` (both apps), `v3` (website).

---

## 2. Firebase projects, and the deploy trap

| Alias | Project | Use |
|---|---|---|
| prod | `prolper-apps` | production: apps, functions, Firestore, hosting |
| dev | `prolper-apps-testing-b4add` | testing |
| (website staging) | `quickfindapp-eaae2` | old staging target, largely unused |

Aliases are **not consistent between repos**. In `prolper_business_app` the
aliases are `dev` / `prod`; in `prolper_customer_app`, `default` is **production**
and `testing` is dev; in `admin-panel`, `default` is production. Read
`.firebaserc` before running anything, and prefer `--project prolper-apps`
explicitly over relying on an alias.

### The trap that will break production

**Two repositories deploy Cloud Functions into the same project,
`prolper-apps`.**

- `prolper_business_app/functions` — the main codebase, 56 functions
- `admin-panel/functions` — codebase **`admin-stats`**, 3 functions
  (`adminStatsTopLevel`, `adminStatsBusinessUserSub`, `adminStatsNightlyReconcile`)

They are kept apart by the `codebase` field in the admin panel's
`firebase.json`. **Never run a blanket `firebase deploy --only functions`
against `prolper-apps`.** From either repo it prunes the other repo's
functions, because the CLI deletes deployed functions it does not find in the
source it was given. Always deploy named functions, or scope to a codebase.

Also never delete these, they are not in either repo's source:

- `ext-firestore-send-email-processqueue` — a Firebase Extension (its install
  etag is pinned in `prolper_business_app/.firebaserc`)
- `stripeConnectWebhook` and `stripeConnectWebhookV2`

### The Cloud Run quota — the reason several odd decisions exist

`run.googleapis.com/cpu_allocation` on `prolper-apps` is **20,000 mCPU** in
`us-central1`, the stock default, never raised. Every Cloud Run container holds
a **full vCPU** regardless of its memory setting, so the real limit is **20
concurrent containers across the whole project**.

Measured 10 December 2026: **one complete booking touches exactly 20 distinct
services.** There is no room for a second concurrent booking. Two outages
resulted, 3 December 17:34–17:37 and 4 December 07:25–09:30, with 320
rejections across 19 services. Neither window contained a deployment — both
were organic traffic, not deploy storms.

What it looks like when it happens: `UNAVAILABLE` on a callable, usually during
a payment, `textPayload=~"exceeded its quota limit"` in Cloud Logging, and **no
function log at all** for that invocation. A plain network drop looks the same
on the client but leaves no server trace.

Depth is nearly free (concurrency 80 per container, so user count barely
matters). **Breadth is what costs** — how many *different* functions are
touched in any 15-minute window. That is why functions were consolidated into
dispatchers, and why instance ceilings were lowered.

A quota increase was refused: self-service reported "not eligible at this
time" and the Basic support plan cannot open a technical case. Remaining
routes are the Sales contact form, Billing support, or upgrading support tier.

---

## 3. What is deployed, and in what state

### Firestore trigger consolidation — done

Firestore triggers were merged into per-collection dispatchers, to cut the
services-per-booking count. Last verified live on both dev and prod in early
December 2026. The admin panel's 13 stat trackers were likewise collapsed into
the 3 `adminStats*` functions.

A Firestore wildcard **can occupy a collection segment** (`{coll}/{docId}`),
which is what made that possible.

### `onTopLevelWritten` — live and proven on DEV, deliberately not in prod

A single wildcard trigger that replaces six per-collection triggers.

**Dev (`prolper-apps-testing-b4add`) is cut over, as of 21 December 2026.**
`onTopLevelWritten` is deployed there, the six originals are deleted,
`config/dispatcher.topLevelEnabled` is `true`, and the probe confirmed all six
routes fire with the right event narrowing — `businessNotifications` once on
create despite two writes, `chats` once on update only.

**Production still runs the six originals, on purpose.** `onTopLevelWritten` is
not deployed to `prolper-apps`, `config/dispatcher` does not exist there, and
the flag **fails closed**, so even an accidental deploy routes nothing. The
prod cutover deletes six working triggers on a system that stays online for
months unmaintained, to buy quota headroom a wound-down product will not use.

Full runbook, including why the deploy order matters and how to roll back:
`prolper_business_app/docs/TOP_LEVEL_DISPATCHER.md`.

It was parked because the product was wound down. Its justification was
headroom against the 20-service cap, which a closing project does not need.

### `nudgeCustomerToAcceptQuote` — LIVE, and the code comment is wrong

`functions/src/customer-functions.ts` carries a comment saying this function is
"NOT DEPLOYED, ON PURPOSE". **That comment is out of date — the function was
deployed and running as of early December 2026**, with its scheduler job
`firebase-schedule-nudgeCustomerToAcceptQuote-us-central1`.

It had not yet sent anything only because no estimate had sat unanswered for
an hour in the observed window. `config/nudges` had `enabled: true` and
`maxNudges: 2`. If customers should not receive automated nudges during or
after the wind-down, **delete the function and its scheduler job**. Trust the
deployed state, not the comment.

### Fan-out — deliberately on the legacy path

`functions/src/fanout.ts` reads `config/fanout.mode`, which is
`"legacy" | "shadow" | "bounded"`. **`config/fanout` is deliberately absent in
production**, so the code falls back to `legacy`. That is intentional, not an
oversight — the geohash-bounded path had not reached 100% agreement in shadow
mode. See `docs/FANOUT_GEOHASH_ROLLOUT.md`.

---

## 4. Firestore documents that behave like code

Changing any of these changes production behaviour with no deploy. They are
the fastest way to fix something and the fastest way to break it.

| Document | Effect |
|---|---|
| `services/services_manifest` | **The single source of truth for which services exist and which are bookable.** The admin panel's Disable button writes `enabled` here. The customer app, the website and See More all follow it. |
| `appContents/customerSuggestions` | The customer home row. Rebuilt automatically by `syncCustomerSuggestions` when a manifest entry's `enabled` changes. Do not hand-edit. |
| `config/app_settings` → `business_app.feature_flags.min_release_serial` | Forces old **business app** builds to update. Per-platform overrides exist because iOS review lags Android. |
| `config/dispatcher` → `topLevelEnabled` | The parked wildcard dispatcher's cutover flag. Absent in production. Fails **closed**. |
| `config/nudges` | `enabled`, `maxNudges` for the nudge schedulers. Fails **open** — absence means on. |
| `config/fanout` → `mode` | Provider fan-out strategy. Absent in production = legacy. |
| `config/payments` | Live `depositRate` and `platformFeeRate`. The code fallbacks in `getPaymentConfig` are 0.10 and 0.10; the live values may differ. |

Note the inconsistency: `config/dispatcher` fails closed, everything else fails
open. That was deliberate — before a cutover, failing open double-processes.

---

## 5. Constraints that are not obvious from the code

**The customer app cannot be force-updated.** The business app has an
`UpdateGate` comparing `kReleaseSerial` (`lib/app_release.dart`, currently 1)
against `min_release_serial`. The customer app has only a `MaintenanceGate` —
**no UpdateGate, no release serial**. A callable is invoked *by name* from the
client, so **no customer-facing callable can ever be renamed, merged or
deleted**: old installs would call a name that no longer exists, forever.
Firestore *triggers* are exempt — they fire by document path, so they can be
consolidated freely with no app release. That asymmetry is why trigger work
went ahead and callable work did not.

**Agora on iOS must come from CocoaPods, never Swift Package Manager.** Both
apps depend on `agora_rtc_engine: ^6.3.2`. SPM ships the wrong Agora SDK build
and calls break in distribution builds — this reached production once and was
fixed on 2 July 2026. There is a note in the customer app's `pubspec.yaml`
about it.

**Line endings are mixed** in `prolper_website`, `prolper_customer_app` and
`prolper_business_app/functions`. A scripted edit that writes LF over a CRLF
file turns a three-line change into a whole-file diff. Check before editing:
`grep -c $'\r' <file>`.

**The website's service list is baked at build time.**
`src/data/serviceStatus.generated.js` is a snapshot of the manifest, used so
pre-rendered pages are correct on first paint; `useServiceStatus()` then
corrects it live in the browser. **Disabling a service in Firestore does not
change the pre-rendered HTML until someone runs `npm run gen:service-status`
and redeploys.** `npm run build:prod` does it as part of the chain.

**The website's icon font is subsetted and the checker reads comments.**
`gen-icon-css.mjs` scans `src/` for `bi-*` tokens and fails the build if one is
missing from the subset — including tokens that appear only inside a code
comment. Check what exists before using a new icon:
`grep -o 'bi-[a-z0-9-]*' src/styles/icons.generated.css | sort -u`

**The website still overclaims the catalogue in hardcoded copy.**
`src/data/siteContent.js` has a hardcoded `SERVICES` array that does not follow
the manifest, and `About.jsx`, `serviceSearch.js` and `data/faqAnswers.js`
derive from it. Four services were bookable at the end; that copy says more.

**Every website change must be recorded in `SITE-CHANGES.md`, in the same
commit.** That file also carries hard-won lessons — read it before editing the
site.

**The `businessUsers` list rule is open in production ON PURPOSE. Do not
close it.** The live ruleset serves
`allow list: if isAuthed() || request.query.limit <= 1`, deployed 4 December
2026 alongside a login fix. It looks like a loose end and it is not: **closing
it breaks login for every user on a build already installed.** The fix ships in
the app, and the customer app cannot be force-updated (see above), so there is
no way to clear those builds. The rule can only be closed after an app release
has gone out and old installs have drained — which, with the product wound
down, means not at all. Leave it.

**Both Flutter repos gitignore `*.md`.** `prolper_business_app/.gitignore`
(line 57) and `prolper_customer_app/.gitignore` (line 55) both ignore every
markdown file. The documentation under `docs/` is tracked only because it was
force-added. **Any new note you write in those repos will be silently dropped
by `git add`** — use `git add -f`, and check `git status` actually shows it.
This file was added that way.

**Functions lint is not enforced on deploy.** `firebase.json`'s predeploy runs
`npm run build` (tsc) only, not `eslint`. The functions codebase carries a
large pre-existing lint backlog; a clean `tsc` is the real gate.

---

## 6. Open debt at wind-down

Nothing below was resolved. Listed worst first.

1. **`GOOGLE_PLACES_KEY` is in git history** (commit `0996eb0`) and was never
   rotated. It is readable by anyone who gets the repository. Rotate it in
   Google Cloud Console, or restrict it by referrer/IP, before the repo
   changes hands.
2. **The `playstoretesting@prolper.com` account has a weak, widely-known
   password** and was never changed. Rotate or delete the account.
3. **`nudgeCustomerToAcceptQuote` is live** despite its comment (see §3).
4. **No quota alert was ever configured.** An alert at 80% of
   `cpu_allocation` (16,000 mCPU) would have given warning before both outages.
5. **`getProviderStats` has a known caching problem** that was never fixed.

---

## 7. Where the rest of the detail lives

In `prolper_business_app/docs/`:

| File | Covers |
|---|---|
| `TOP_LEVEL_DISPATCHER.md` | The parked wildcard dispatcher, cutover and rollback |
| `FANOUT_GEOHASH_ROLLOUT.md` | Provider fan-out modes and why legacy is still on |
| `FIRESTORE_SECURITY_RULES.md` | Rules design |
| `API_KEYS_AND_CLIENT_SECRETS.md` | Which keys exist and where they live |
| `SERVICE_AREA.md` | Service-area and geo handling |
| `POSTMORTEM_2026_09_07.md` | A previous production incident |
| `APP_SIZE_REDUCTION.md`, `COLOUR_SYSTEM.md` | App build size, app theming |

In `prolper_website/`: `SITE-CHANGES.md` (change log **and** lessons),
`SEO.md`, `SEO-Overview.md`, `REDESIGN.md`.

---

## 8. If you are restarting this

The quickest orientation, in order:

1. Read `services/services_manifest` in Firestore. It tells you what the
   product currently offers better than any code does.
2. Read §2 of this file before running any deploy command.
3. Run `firebase functions:list --project prolper-apps` and compare it against
   the 56 exported functions in `prolper_business_app/functions/src` plus the
   3 in `admin-panel/functions/src`. Anything deployed that is not in source is
   either an extension, a Stripe webhook, or drift.
4. Assume the 20-container cap is still in force until you have checked the
   quota yourself.
