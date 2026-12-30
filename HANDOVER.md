# Prolper — handover

Written 18 December 2026 as the product was wound down. **Substantially revised
25 December 2026**, when the product was being relaunched as a cleaning-only
marketplace and the engineer who wrote this was leaving.

This file is identical in all four Prolper repositories. It records what the
code cannot tell you: which repo is which, what is actually deployed, which
Firestore documents behave like code, and which traps will bite someone who
picks this up cold.

**What is verified, and when.** The 18 December version carried a warning that
live state had not been checked, because the Google Cloud credentials had
expired. That gap is now closed for the parts marked below: production was
measured directly on **24 December 2026**, including a real end-to-end booking.
Anything still carrying an early-December date is last-known state — check it
before trusting it.

**No credentials or secret values appear in this file, by design.** Where one
needs rotating, §6 says which and where it lives. See
`prolper_business_app/docs/API_KEYS_AND_CLIENT_SECRETS.md` for the inventory.

**Read §9 first if something is broken right now.**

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

Working branches: `optimised-build` (both apps), `v3` (website). These carry the
December 2026 relaunch work.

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
- `admin-panel/functions` — codebase **`admin-stats`**, **5** functions:
  `adminStatsTopLevel`, `adminStatsBusinessUserSub`, `adminStatsCustomerUsage`,
  `adminStatsCalls`, `adminStatsNightlyReconcile`

  *(The 18 December version of this file said 3 and named only the first,
  second and last. `adminStatsCustomerUsage` and `adminStatsCalls` were
  missing — and `adminStatsCustomerUsage` was the single largest source of
  quota refusals on 22 December, 43 of 50. Count them from `index.ts` rather
  than trusting a list.)*

They are kept apart by the `codebase` field in the admin panel's
`firebase.json`. **Never run a blanket `firebase deploy --only functions`
against `prolper-apps`.** From either repo it prunes the other repo's
functions, because the CLI deletes deployed functions it does not find in the
source it was given. Always deploy named functions, or scope to a codebase.

**Deploy named functions from the REPO ROOT, never from `functions/`.** The CLI
finds `firebase.json` by walking up, so the predeploy runs and `tsc` succeeds
and everything looks fine — but `"source": "functions"` resolves relative to the
current directory, so from inside `functions/` it looks for `functions/functions`,
discovers nothing, and fails with:

```
Error: No function matches given --only filters. Aborting deployment.
```

That message points nowhere near the cause and reads like a bad function name.
It aborts before touching anything, so production is safe — but check your `pwd`
before you go hunting for a typo in the filter.

**Exactly one deployed function is not in either repo's source:**

- `ext-firestore-send-email-processqueue` — a Firebase Extension (its install
  etag is pinned in `prolper_business_app/.firebaserc`). **Never delete it**; no
  deploy can recreate it.

Earlier revisions of this file also listed `stripeConnectWebhook` and
`stripeConnectWebhookV2` as absent from source. **That was wrong** — they are at
`functions/src/index.ts:5226` and `functions/src/stripe-connect.ts:570`, and a
deploy does recreate them. The error mattered because §8 tells you to reconcile
deployed functions against source: expecting three unexplained extras and
finding one reads as two functions having been pruned.

They do still need care, for a different reason: their URLs are registered with
Stripe, so while they are missing, live Connect webhooks fail silently and
Stripe's retries may expire. Deleting one is recoverable by redeploying under
the same name; the damage is the gap, not the loss.

**Verified 25 December 2026:** 61 cloud functions in source, 62 deployed,
nothing in source missing from production, and the single extra is the
extension above. That reconciliation is the reliable health check — run it with
the commands in §8 rather than comparing raw counts, which drift for reasons
that are not pruning.

### The Cloud Run quota — the reason several odd decisions exist

This is the single most important thing in this file. Most of the strange
architecture exists because of it.

`run.googleapis.com/cpu_allocation` on `prolper-apps` is **20,000 mCPU** in
`us-central1`. Its shape matters: `refreshInterval: "minute"`,
`containerType: PROJECT`, `dimensions: ["region"]`. So it is a **per-minute
budget, per region, across the whole project**.

#### READ THIS FIRST: the limit was cut 10x on 1 December 2026

**This project held 200,000 mCPU — 200 vCPU — until 1 December 2026, and was
reduced to 20,000 between 18:00 and 19:00 UTC that day.** Earlier revisions of
this file called 20,000 "the stock default, never raised." That was wrong, and
it sent at least one person down the wrong path.

Verified 25 December 2026 from
`serviceruntime.googleapis.com/quota/limit`, limit name
`CpuAllocPerProjectRegion`, region `us-central1`: 200,000 every day from
15 October (the edge of Monitoring retention) through 1 December 18:00 UTC,
then 20,000 from 19:00 UTC onward. 49 daily points at the old value, 23 at the
new one.

The before/after is as clean as this kind of evidence gets:

| Window | Limit | Container-start refusals |
|---|---|---|
| 24 Nov – 1 Dec 18:00 UTC | 200,000 mCPU | **0** |
| 1 Dec 19:00 UTC – 9 Dec | 20,000 mCPU | **1,945** |

Same code, same traffic, same architecture. Only the ceiling moved.

**Nobody on this project did it.** There is no quota-change entry in the audit
log, and zero admin-activity entries of any kind in that eight-hour window. It
was applied from Google's side with no customer-visible record and no notice.

It was not a change to Google's global default either. `gcloud alpha services
quota list` now reports `defaultLimit` 20,000 for all 43 regions with
`effectiveLimit` equal to it, so the 200,000 was a **project-specific override
that was removed or expired**. Searching for a public announcement finds
nothing, because the published default never changed — this project's override
did.

**What follows from this, and it matters more than anything else in §2:**

1. **The architecture was never the problem.** The same ~82-service topology
   ran for ten weeks under a 200 vCPU ceiling with zero refusals. The trigger
   consolidation, the instance ceilings and the `cpu: 0.5` work are all
   compensation for a 10x cut, not fixes for bad design. Keep them as hygiene;
   do not read them as evidence the system was built wrong.
2. **Restoring the limit is the highest-value action available**, and it needs
   no code change. §6 carries the request to send, with the evidence.
3. The `NOT_ENOUGH_USAGE_HISTORY` refusal on a self-service increase is
   consistent with automated reclamation based on low usage: the same logic
   that took the quota away blocks the self-service route to getting it back.
   It needs a human.

Three things about it are not obvious and were each measured on 24 December 2026:

1. **One container = exactly 1,000 mCPU**, whatever its memory setting. So the
   budget is a cap of **20 concurrently-warm services**.
2. **Idle containers consume the quota identically to busy ones.** At 09:39 all
   18 live instances reported state `idle` and were still consuming 18,000 mCPU.
   This is the counter-intuitive part: *the cap is on how many services are
   warm, not on how much work they are doing.*
3. **Deployed service count is not the same as quota cost.** 63 services are
   deployed; only 1–2 are warm at idle baseline. A cold service costs nothing.

**Breadth is what costs — how many *different* functions get touched in a short
window. Depth is nearly free.** With concurrency 80 and `maxInstances: 3`, one
function serves 240 concurrent requests on three containers. That is why
Firestore triggers were consolidated into dispatchers, and why
`setGlobalOptions({ maxInstances: 3 })` exists in
`functions/src/runtime-options.ts:47`.

#### The trap in "just lower the CPU"

The obvious fix is `cpu: 0.5` to get two services per 1,000 mCPU. **Do not apply
it globally.** From `firebase-functions/lib/v2/options.d.ts:93-95`, verbatim:

> "A value of null restores the default concurrency (80 when CPU >= 1, 1
> otherwise). Concurrency cannot be set to any value other than 1 if `cpu` is
> less than 1."

So `cpu: 0.5` silently forces **concurrency to 1**. Combined with
`maxInstances: 3`, that function then serves **three concurrent requests total**,
down from 240. On a user-facing callable that is far worse than the quota
pressure it relieves.

**The test is not "background or user-facing."** It is **"does this function
rely on concurrency to absorb bursts?"** If it does, `cpu: 0.5` costs more quota
than it saves.

`adminStatsTopLevel` is the clearest example. It matches every two-segment
document path in the database — 206 executions in one 38-minute booking window.
At `cpu: 1` and concurrency 80, a single container absorbs a whole burst of
writes for 1 vCPU. At concurrency 1, each event needs its own container, so the
same burst claims up to `maxInstances` of them: **more quota, not less**, plus
events queued behind Eventarc retries.

So `cpu: 0.5` is correct only where concurrency was never doing any work —
in practice, **scheduled jobs**: the five `onSchedule` functions in
`prolper_business_app` and `adminStatsNightlyReconcile` in the admin panel. All
six carry it as of 25 December.

For a busy trigger, **lower `maxInstances` instead**. That bounds the worst case
without destroying the concurrency that makes one container efficient.

#### `maxInstances` cannot reserve capacity — only `minInstances` can

This one is worth reading twice, because the code used to assert the opposite
and it reads as obviously sensible.

`runtime-options.ts` carried `PAYMENT_MAX_INSTANCES = 10` with the rationale
that payment functions "must not be starved by background work competing for
the same 20 vCPU, so they are allowed more than the global default."

**That does not work.** `maxInstances` is a cap, not a floor. The quota is
project-wide and first-come-first-served, so a higher ceiling on
`acceptEstimate` reserves nothing for it — it only means that *if* it reaches
the quota first, it may take more. Under contention it was exactly as exposed
as everything else, while six functions could claim 60 vCPU of a 20 vCPU budget
between them, starving the background work the comment blamed.

Corrected 25 December 2026:

| | Payment ceiling, worst case | Held permanently |
|---|---|---|
| Before | 6 × 10 = **60 vCPU** | 0 |
| After | 6 × 4 = **24 vCPU** | **2 vCPU** |

`PAYMENT_MAX_INSTANCES` is now **4** — still 320 concurrent requests per
function at concurrency 80, far beyond any traffic seen here. And
`WARM_MIN_INSTANCES = 1` puts a **warm container** on three functions, because
a container that is already running cannot be refused a cold start. No ceiling,
at any value, achieves that.

**Each of the three earned it by failing in production:**

| Function | When it failed | What the user saw |
|---|---|---|
| `acceptEstimate`, `createPaymentIntent` | 4 Dec 2026 | `UNAVAILABLE` *after* the deposit had been charged |
| `initiateCall` | 22 Dec 2026, 20:21 UTC | Refused a container 5×, then "aborted after waiting"; a provider's call never reached the server |

`customerInitiateCall` succeeded in that same 22 December window. Be precise
about what that shows: it was **not configured warm** — it has no
`minInstances` either — it simply happened to hold a live container from recent
traffic. Same quota pressure, same minute, opposite outcome, and the only
difference was whether a container already existed. That is the argument for
making warmth deliberate rather than leaving it to whoever called last.

**Two costs, stated so nobody is surprised:**

- 3 vCPU of 20 held continuously. Baseline moves from roughly 2 to 5. Median
  utilisation was 10%, so this spends headroom that was sitting idle — which is
  the point of doing it.
- **Min instances bill continuously**, roughly $15–45/month for the three. If
  someone auditing spend finds unexplained always-on Cloud Run cost, this is it.

**Do not extend `minInstances` further without re-measuring.** Each one is
another vCPU permanently gone from 20, and past a handful the warm containers
starve the cold starts they exist to protect. The bar is "this function's cold
start has demonstrably failed a user", not "this function seems important".

#### What the quota actually cost, measured over 30 days

**1,995 refusals, on only three days:**

| Date | Refusals | Note |
|---|---|---|
| 3 Dec | 1,911 | pre-consolidation; also the 82.5% cost day |
| 4 Dec | 34 | |
| 22 Dec | 50 | over nine minutes |

The other 27 days were clean, including 17 consecutive clean days 5–21 December.

The 22 December breakdown: `adminstatscustomerusage` 43, `initiatecall` 5,
`nudgecustomertoacceptquote` 1, `declinecall` 1. **Total user-visible damage in
30 days: one failed call, over nine minutes.** Nobody noticed at the time —
which is the real finding, and why §6 still lists alerting as open debt.

What it looks like when it happens: `UNAVAILABLE` on a callable, usually during
a payment, `textPayload=~"exceeded its quota limit"` or `aborted after waiting`
in Cloud Logging, and **no function log at all** for that invocation. A plain
network drop looks identical on the client but leaves no server trace.

#### Headroom, measured

Over a five-hour window on 24 December: median **2,000 mCPU (10%)**, mean 4,065,
max 20,000. Fourteen minutes were at or above 90%; **one minute hit 100%**
(09:27, during a voice call). Idle baseline is 1,000–2,000 mCPU.

#### Getting the quota back

This is a **restoration**, not an increase, and asking for it the second way is
much weaker. Self-service has refused twice; as of 24 December the reason is
`NOT_ENOUGH_USAGE_HISTORY`. Basic support cannot open a technical case, so the
routes are the Sales contact form, Billing support, or upgrading support tier.

Send the facts, not a request for a favour:

> This project held 200,000 mCPU for `run.googleapis.com/cpu_allocation` in
> `us-central1` continuously through 1 December 2026, 18:00 UTC. It was reduced
> to 20,000 between 18:00 and 19:00 UTC that day — a 10x reduction.
>
> No quota change was requested or made by any principal on this project. The
> Cloud Audit Log contains no quota-change entry and no admin-activity entries
> of any kind in that window.
>
> The reduction caused 1,945 Cloud Run container-start refusals in the seven
> days following, against zero in the seven days preceding, with no change to
> application code or traffic in that period. User-visible failures included a
> customer's estimate acceptance failing with UNAVAILABLE after their deposit
> had already been charged.
>
> Please restore the prior limit of 200,000 mCPU.

Evidence to attach, all reproducible:

- `serviceruntime.googleapis.com/quota/limit`, limit name
  `CpuAllocPerProjectRegion`, `us-central1`, 15 October to date — shows the step
  from 200,000 to 20,000.
- The refusal counts above, from Cloud Logging, filtering
  `textPayload=~"exceeded its quota limit" OR textPayload=~"aborted after waiting"`.
- The empty audit log for 2026-12-01T15:00Z–23:00Z.

---

## 3. What is deployed, and in what state

### Firestore trigger consolidation — done

Firestore triggers were merged into per-collection dispatchers to cut the
services-per-booking count. The admin panel's 13 stat trackers were likewise
collapsed into the 3 `adminStats*` functions.

A Firestore wildcard **can occupy a collection segment** (`{coll}/{docId}`),
which is what made that possible.

### `onTopLevelWritten` — CUT OVER IN PRODUCTION AND VERIFIED

**This section was rewritten on 25 December. The previous version said the
dispatcher was deliberately parked and not in production. That is no longer
true — it was cut over on 24 December 2026 and verified the same day.**

A single wildcard trigger that replaces six per-collection triggers.

Production state: `onTopLevelWritten` is deployed to `prolper-apps`, the six
originals are deleted, and `config/dispatcher.topLevelEnabled` is `true`.

**Verified end to end on a real booking**, `BK-212061095773`, 24 December
08:48:40–09:26:35 UTC:

| Check | Result |
|---|---|
| Distinct services in the exact booking window | **22** (805 log rows, not truncated) |
| Six deleted dispatchers — any still firing? | **None.** `ontoplevelwritten` absorbed all 434 executions |
| Did every route fire? | **All six**: `businessUsers` 50, `bookings` 35, `chats` 21, `businessNotifications` 12, `jobFeed` 5, `ratings` 2 |
| Severity | 423 INFO, 1 ERROR (Meta CAPI, see §6), 4 blank |
| Quota refusals in the window | **Zero** |
| Provider counter drift (`repair-provider-stats.mjs`, dry run, re-run after the booking) | 42 providers, **0 would change** |

Like-for-like, the same flow pre-cutover used 27 services. So the cutover
delivered **27 → 22, five fewer**, as predicted.

**Do not compare 22 against the "expected 16" figure in older notes.** That
projection counted a narrower scope and the mismatch is a scope difference, not
a regression. The 27 → 22 comparison is the honest one.

Full runbook, including deploy order and rollback:
`prolper_business_app/docs/TOP_LEVEL_DISPATCHER.md`.

### A duplicate wildcard nobody has merged yet

`admin-panel/functions/src/index.ts:172` declares:

```ts
export const adminStatsTopLevel = onDocumentWritten("{coll}/{docId}", ...)
```

That is **the same document path as `onTopLevelWritten`**. Both fire on every
top-level write — 206 and 319 executions respectively on the same writes. They
live in different repos and different codebases, which is why it went unnoticed.

Merging them is a real saving and is listed in §6. It is safe work — both are
Firestore triggers, so no client is coupled to them.

### `nudgeCustomerToAcceptQuote` — LIVE, and the code comment is wrong

`functions/src/customer-functions.ts` carries a comment saying this function is
"NOT DEPLOYED, ON PURPOSE". **That comment is out of date — the function is
deployed and running**, with its scheduler job
`firebase-schedule-nudgeCustomerToAcceptQuote-us-central1`. It appeared in the
22 December quota refusals, which is independent confirmation that it runs.

`config/nudges` had `enabled: true` and `maxNudges: 2`. If customers should not
receive automated nudges, **delete the function and its scheduler job**. Trust
the deployed state, not the comment.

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
| `services/services_manifest` | **The single source of truth for which services exist and which are bookable.** The admin panel's Disable button writes `enabled` here. The customer app, the website and See More all follow it. As of 25 December it holds 139 services with **1 enabled: cleaning**. |
| `appContents/customerSuggestions` | The customer home row. Rebuilt automatically by `syncCustomerSuggestions` when a manifest entry's `enabled` changes. Do not hand-edit. |
| `config/app_settings` → `<app>.feature_flags.min_release_serial` | **Hard** update gate — blocks the app until the user updates. Exists for `business_app` and, since 23 December, `customer_app`. Per-platform overrides (`_ios`, `_android`) exist because iOS review lags Android. |
| `config/app_settings` → `<app>.feature_flags.recommended_release_serial` | **Soft** update prompt — offers an update, does not block. Added 25 December. Same per-platform overrides. See §5. |
| `config/dispatcher` → `topLevelEnabled` | The wildcard dispatcher's cutover flag. **Now `true` in production.** Fails **closed**, so clearing it rolls back. |
| `config/nudges` | `enabled`, `maxNudges` for the nudge schedulers. Fails **open** — absence means on. |
| `config/fanout` → `mode` | Provider fan-out strategy. Absent in production = legacy. |
| `config/payments` | Live `depositRate` and `platformFeeRate`. The code fallbacks in `getPaymentConfig` are 0.10 and 0.10; the live values may differ. |

Note the inconsistency: `config/dispatcher` fails closed, everything else fails
open. That was deliberate — before a cutover, failing open double-processes.

---

## 5. Constraints that are not obvious from the code

### Updates: what can and cannot be forced

**This replaces the 18 December text, which said the customer app could not be
force-updated at all.**

Both apps now have an `UpdateGate` comparing `kReleaseSerial` against
`min_release_serial`. Current serials: **customer app 1**
(`lib/app_release.dart:24`), **business app 2** (`lib/app_release.dart:26`).

Both also have a **soft** path, added 25 December: `SoftUpdatePrompt`
(`lib/widgets/soft_update_prompt.dart`) compares against
`recommended_release_serial` and *offers* an update instead of blocking. It
shows only when the user is signed in, is not already hard-blocked, and has not
already answered for that serial (remembered in `SharedPreferences` under
`soft_update_answered_serial`). The two gates are mutually exclusive by design
and there are 14 tests covering that in `test/soft_update_serial_test.dart`.

**But the gate does not help with installs that predate it.** As of 25 December
the gated customer build is **not live on any store**, so existing installs have
no gate in them and cannot be forced off. Until a gated build has shipped and
old installs have drained:

> **No customer-facing callable can be renamed, merged or deleted.** A callable
> is invoked *by name* from the client; an old install would call a name that no
> longer exists, forever.

Firestore *triggers* are exempt — they fire by document path, so they can be
consolidated freely with no app release. **That asymmetry is the single reason
trigger work went ahead and callable work did not.** It is also why the
33-callables-into-6 consolidation was deliberately **not** started: it is a
multi-week migration whose tail depends on users updating.

### The region is not as movable as it looks

An attractive-sounding fix is to split functions across regions, since the quota
has `dimensions: ["region"]`. It is mostly blocked, and this was checked
properly:

- **Firestore triggers are pinned to the database location.** Firestore is
  `nam5`; all 15 Eventarc Firestore triggers are in `nam5` and cannot be moved
  to an arbitrary region.
- **27 callable call sites across both apps use the default region.**
  `FirebaseFunctions.instance` defaults to `us-central1`; 6 more name it
  explicitly. Moving a callable breaks installed apps — same reason as above.
- **8 `onRequest` webhook URLs embed the region**, including `stripeWebhook`,
  `stripeConnectWebhook` and `stripeConnectWebhookV2`. Moving one means
  re-registering it with Stripe.

Only the **5 `onSchedule` functions** are safely movable. That is about five
slots of relief, not twenty. Plan accordingly.

### Android release builds can package weeks-old Dart code

**This one shipped a production bug.** Gradle's `mergeNativeLibs` can reuse a
stale `libapp.so`: Android APKs shipped 2-December Dart code for three weeks
while the Flutter source was current. iOS is unaffected.

**Always `flutter clean` before a release build, and verify the artifact by
string** rather than trusting the build log. `scripts/build_release.sh` does
this check — use it instead of a bare `flutter build`.

### The Places key is compile-time — rotate it BEFORE you build

`GOOGLE_PLACES_KEY` is read via `String.fromEnvironment` (e.g.
`lib/widgets/map_picker_screen.dart:94`) and injected by `--dart-define` in
`scripts/build_release.sh:47`. **It is baked into the binary.**

So rotating the key *after* an upload leaves the shipped app with a dead key and
**address search fails silently** — `String.fromEnvironment` defaults to `""` and
the Places API simply returns nothing. The script's header comment records this
exact failure having happened. The order is always: **rotate → build → upload.**

**This matters to whoever rotates the key, which as of 25 December is not the
outgoing engineer.** A rotation without a matching release breaks address search
for every installed user, with no server-side fix available.

### Agora on iOS must come from CocoaPods, never SPM

Both apps depend on `agora_rtc_engine: ^6.3.2`. SPM ships the wrong Agora SDK
build and **calls break in distribution builds** — this reached production once
and was fixed on 2 July 2026. There is a note in the customer app's
`pubspec.yaml` about it.

### Line endings are mixed

In `prolper_website`, `prolper_customer_app` and `prolper_business_app/functions`.
A scripted edit that writes LF over a CRLF file turns a three-line change into a
whole-file diff. Check before editing: `grep -c $'\r' <file>`.
`lib/Others/AppSettings.dart` (customer) and `lib/settings/Appsettings.dart`
(business) are both CRLF — these are edited often, so they bite often.

### The website's service list is baked at build time

`src/data/serviceStatus.generated.js` is a snapshot of the manifest, used so
pre-rendered pages are correct on first paint; `useServiceStatus()` then
corrects it live in the browser. **Disabling a service in Firestore does not
change the pre-rendered HTML until someone runs `npm run gen:service-status`
and redeploys.** `npm run build:prod` does it as part of the chain.

### The website's icon font is subsetted and the checker reads comments

`gen-icon-css.mjs` scans `src/` for `bi-*` tokens and fails the build if one is
missing from the subset — **including tokens that appear only inside a code
comment**. Check what exists before using a new icon:
`grep -o 'bi-[a-z0-9-]*' src/styles/icons.generated.css | sort -u`

### The website is cleaning-only, and one line controls it

**This replaces the 18 December note saying the site overclaims the catalogue.**
That was fixed on 25 December. `SERVICES` in `src/data/siteContent.js` is now a
single entry, and `SERVICE_CONTENT`, `ALL_SERVICE_IDS`, `relatedServices()`, the
routes, the sitemap, `llms.txt` and the prerender list all derive from it — so
**that one array is the whole switch**. Routes fell from ~100 to 15.

The eight withdrawn services have **16 permanent redirects** in `firebase.json`
(`/service/<id>` and `/service/<id>/**` → `/services`). If a service returns,
remove its redirects or its new pages will 301 away.

Two testimonials in `REVIEWS` are still stock and are labelled "Cleaning"
without naming a trade in their text. **Three others were deleted rather than
reworded**, because retargeting a sentence attributed to a named customer
invents a testimonial that person never gave. Keep that rule.

### Contact details have one source of truth, and a build check

`src/data/contact.js` holds the email, phone (display, E.164 and schema.org
forms) and location. The number changed to **(647) 460-0115** on 25 December.

`index.html` cannot import a JS constant, so it carries the only remaining
duplicate — guarded by `scripts/check-contact.mjs`, wired into `build:prod`.
It fails the build if `index.html` drifts from `contact.js`, **or if the retired
number reappears from an old branch**. It has been negative-tested.

### The domain is www-only, and the apex is a redirect

`https://www.prolper.com` is the real site. The bare `prolper.com` serves
nothing of its own — it exists purely to 301 to `www`.

Everything is www-canonical: `og:url`, `twitter:image`, the canonical tag and
all 16 sitemap URLs point at `https://www.prolper.com`, and there is **not one**
bare-apex reference anywhere in source. Keep it that way. If you ever make the
apex serve content instead of redirecting, you create duplicate content across
two hostnames and split the ranking.

**History, because the leftovers are confusing.** The apex was originally wired
to a site called `prolper-client` in an old staging project, `quickfindapp-eaae2`.
That project no longer exists — the API answers `project doesn't exist` and
`prolper-client.web.app` returns 404. When the site moved to `prolper-apps`,
**only `www` came across.** The apex was left pointing at Firebase by DNS but
registered to nothing, so Firebase answered it with its fallback
`CN=firebaseapp.com` certificate and every browser refused to open
`prolper.com` with a certificate-name mismatch. Found 30 December 2026; it had
been failing for an unknown length of time, because nothing queryable records
when that staging project was deleted.

The name `prolper-client` survives in `.firebaserc` as a **deploy-target alias**
that now maps to the site `prolper-apps`. That is why it still looks live. It is
not a site; do not go looking for one.

The apex was registered on `prolper-apps` as a redirect-only custom domain
(`redirectTarget: www.prolper.com`) on 30 December 2026. **It does not finish
provisioning until one DNS record is changed at the registrar** — see §9.

### Every website change must be recorded in `SITE-CHANGES.md`, in the same commit

That file also carries hard-won lessons — read it before editing the site.

### The `businessUsers` list rule is open in production ON PURPOSE

The live ruleset serves `allow list: if isAuthed() || request.query.limit <= 1`,
deployed 4 December 2026 alongside a login fix. It looks like a loose end and it
is not: **closing it breaks login for every user on a build already installed.**

It can only be closed once a fixed build has shipped and old installs have
drained. **This is now unblocked in principle** — the apps have update gates —
but it still needs the gated builds live on the stores first. Track it as
depending on that, not as free to close.

### Both Flutter repos gitignore `*.md`

`prolper_business_app/.gitignore` line 57 and `prolper_customer_app/.gitignore`
line 55 both ignore every markdown file; only `README.md` and `docs/*.md` are
re-included. **A new note at the repo root will be silently dropped by
`git add`** — use `git add -f`, and check `git status` actually shows it. This
file is tracked that way.

### Functions lint is not enforced on deploy

`firebase.json`'s predeploy runs `npm run build` (tsc) only, not `eslint`. The
functions codebase carries a large pre-existing lint backlog; a clean `tsc` is
the real gate.

### Pre-existing test failure

`prolper_customer_app/test/widget_test.dart` — "Counter increments smoke test" —
**fails, and failed before any of the December work**. Confirmed by stashing.
Do not treat it as a regression you caused. The same applies to the
`AppSettings.dart` filename lint and six `main.dart` infos.

---

## 6. Open debt

Nothing below is resolved. Worst first.

### Credentials that must be rotated

**These were handed over rather than rotated.** None of the values are recorded
in this file; see `prolper_business_app/docs/API_KEYS_AND_CLIENT_SECRETS.md`.

1. **`GOOGLE_PLACES_KEY` is in git history** (commit `0996eb0`) and was also
   exposed in a chat transcript, so it must be treated as public. Rotate it in
   the Google Cloud console — **and read the compile-time warning in §5 first,
   or you will silently break address search in every shipped app.** Restricting
   it by referrer/IP is a partial mitigation that needs no release.
2. **A Firebase App Check debug token for production `prolper-apps` was
   exposed.** It is currently **unregistered**, which is the safe state.
   **Do not register it.** If it ever was registered, remove it.
3. **The `playstoretesting@prolper.com` account has a weak, widely-known
   password** and was never changed. Rotate or delete the account.

### Correctness

4. **Meta CAPI has never recorded a single server-side Purchase conversion.**
   Root-caused on 24 December. The secret `META_CUSTOMER_APP_ID`
   (`functions/src/index.ts:48`) holds the **Facebook App ID**, not a dataset id
   — the same value ships publicly as `facebook_app_id` in
   `android/app/src/main/res/values/strings.xml:5` and `FacebookAppID` in
   `ios/Runner/Info.plist:109`. It is read into `capiDataset`, passed as
   `datasetId`, and interpolated into
   `https://graph.facebook.com/${GRAPH_VERSION}/${e.datasetId}/events`
   (`meta-capi.ts:148`) — which is the **pixel/dataset** endpoint. Meta replies
   `400 GraphMethodException, code 100, subcode 33`.

   **The fix is to supply the real Events Manager Dataset/Pixel ID.** It was
   deliberately not guessed. Note the failure was *silent* until 24 December
   (secrets were undeclared, so `.value()` returned empty and a guard
   short-circuited) — 7 log lines that day, zero in the preceding 14. It sits
   inside `Promise.allSettled`, so it is attribution-only and breaks nothing
   else. Marketing spend has been optimised against no conversion data.

5. **No quota alert has ever been configured.** This is the highest-value
   remaining item **and it matters most now that nobody is watching.** Alert on
   `cpu_allocation` above 80% (16,000 mCPU) and on any `aborted after waiting`
   log line. Route it somewhere that still has a reader. The 22 December
   incident lasted nine minutes and was found only by going looking.

6. **`getProviderStats` has a known caching problem** that was never fixed.

### Capacity work

7. **A region split for the 5 `onSchedule` functions**, worth ~2.5 slots.
   Changing a function's region deletes and recreates it, and recreates its
   Cloud Scheduler job, so do it deliberately rather than as a side effect of
   another deploy. These are the only functions safely movable — see §5.

   *(The CPU work itself is done: all six scheduled jobs across the two
   codebases run at `cpu: 0.5` as of 25 December. Do not extend it to the
   `adminStats*` triggers — §2 explains why that would cost quota rather than
   save it. An earlier revision of this file recommended exactly that, and
   was wrong.)*
8. **Merge the duplicate `{coll}/{docId}` wildcard** (§3). Safe — triggers only.
9. **Get the 200,000 mCPU quota restored. This is the single highest-value
   item on this list and needs no code change.** The limit was cut 10x on
   1 December 2026 from Google's side with no notice and no action on this
   project; §2 has the evidence and the text to send. Everything else in this
   section is compensation for that cut.
10. **Grouping the 33 callables into ~6** is the big structural win and was
    **deliberately left unstarted**. It requires gated builds live on both
    stores, then a migration period that depends on users updating. Starting it
    without someone to finish it leaves half the traffic on old names and half
    on new, which is worse than not starting. Do it only with an owner who will
    see it through.

### Content

11. Replace the two remaining stock testimonials with real cleaning reviews
    (§5).
12. Confirm whether (647) 460-0115 also needs updating on the Google Business
    Profile, the store listings and email signatures — the repos are done, the
    outside world is not.

---

## 7. Where the rest of the detail lives

In `prolper_business_app/docs/`:

| File | Covers |
|---|---|
| `TOP_LEVEL_DISPATCHER.md` | The wildcard dispatcher: cutover, verification, rollback |
| `FANOUT_GEOHASH_ROLLOUT.md` | Provider fan-out modes and why legacy is still on |
| `FIRESTORE_SECURITY_RULES.md` | Rules design |
| `API_KEYS_AND_CLIENT_SECRETS.md` | Which keys exist and where they live |
| `SERVICE_AREA.md` | Service-area and geo handling |
| `POSTMORTEM_2026_09_07.md` | A previous production incident |
| `APP_SIZE_REDUCTION.md`, `COLOUR_SYSTEM.md` | App build size, app theming |

In `prolper_website/`: `SITE-CHANGES.md` (change log **and** lessons),
`SEO.md`, `SEO-Overview.md`, `REDESIGN.md`.

---

## 8. If you are picking this up

The quickest orientation, in order:

1. Read `services/services_manifest` in Firestore. It tells you what the
   product currently offers better than any code does.
2. Read §2 of this file before running any deploy command. The quota explains
   most of the architecture, and the deploy trap will take production down.
3. Read §5 on updates before touching any callable name.
4. Run `firebase functions:list --project prolper-apps` and compare it against
   the exported functions in `prolper_business_app/functions/src` plus the 5 in
   `admin-panel/functions/src`. Anything deployed that is not in source is
   either an extension, a Stripe webhook, or drift.
5. Check the quota yourself before assuming any number in §2 still holds.

---

## 9. If it is broken right now

**Symptom: callables failing with `UNAVAILABLE`, often during payment, with no
function log for the invocation.**

That is the quota (§2). Check it:

```
gcloud logging read 'textPayload=~"exceeded its quota limit" OR textPayload=~"aborted after waiting"' \
  --project prolper-apps --freshness=1h --limit=200
```

Beware: `--limit=N` **silently truncates**, and returning exactly N rows is the
tell. Raise the limit and re-run before concluding anything from a count.

Mitigations, cheapest first: re-request the quota increase (§6.9); apply
`cpu: 0.5` to the background functions only (§6.7); lower `maxInstances` on
whatever is burning slots.

**Symptom: top-level Firestore triggers misbehaving, or double-processing.**

Roll the dispatcher back by setting `config/dispatcher.topLevelEnabled` to
`false` in Firestore. **No deploy needed — it fails closed.** Then follow
`docs/TOP_LEVEL_DISPATCHER.md` to redeploy the six originals if you need them
back. Verification queries that were actually used are in that runbook.

**Symptom: address search returns nothing in a shipped app.**

The Places key was rotated after the build. See §5 — the key is compiled in. You
need a new build with the new key; there is no server-side fix.

**Symptom: an Android build appears to ignore your Dart changes.**

Stale `libapp.so` (§5). `flutter clean`, rebuild with
`scripts/build_release.sh`, and verify by string.

**Symptom: the admin panel's `adminStats*` functions have disappeared.**

Someone ran a blanket functions deploy from `prolper_business_app`. See §2.
Redeploy them from the admin panel repo, scoped to the `admin-stats` codebase.

**Symptom: `prolper.com` will not open, but `www.prolper.com` works.**

A certificate-name mismatch on the apex, not an outage — the server is up and
answering, it just has no certificate for that name. Confirm with:

```
echo | openssl s_client -connect 199.36.158.100:443 -servername prolper.com 2>&1 | grep subject=
```

`CN=firebaseapp.com` means Firebase does not recognise the hostname and is
serving its fallback cert. The apex IS registered as a redirect (§5), but
Firebase reports `OWNERSHIP_MISSING` until **one TXT record changes at the
registrar** (GoDaddy; nameservers `ns63`/`ns64.domaincontrol.com`), on host `@`:

- **remove** `hosting-site=prolper-client` — claims the apex for the deleted staging site
- **add** `hosting-site=prolper-apps`

Leave the `A` record alone: `199.36.158.100` is already exactly what Firebase
expects. Keep both `google-site-verification` records and the SPF record. Then
watch it with:

```
curl -s -H "Authorization: Bearer $(gcloud auth print-access-token)" \
  -H "x-goog-user-project: prolper-apps" \
  "https://firebasehosting.googleapis.com/v1beta1/projects/prolper-apps/sites/prolper-apps/customDomains/prolper.com"
```

Done when `ownershipState` is `OWNERSHIP_ACTIVE` and `cert.state` is
`CERT_ACTIVE`. Until then the ACME challenge returns 404, which is expected and
not a separate fault.
