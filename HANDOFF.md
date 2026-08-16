# BONBAB App — Handoff Reference

This document is for whoever picks up this codebase next, whether that's a
successor engineer or a future version of the current one who's forgotten
the details. It's written to be understood **without** access to any prior
chat history or Claude Code session — everything a new maintainer needs to
get oriented, run the app, deploy a change, and understand what's still
unfinished should be here.

For a project pitch / portfolio-style summary, see [README.md](./README.md).
This document is the operational one: file map, deploy steps, secrets,
known gaps.

**Last updated**: 2026-08-16, after a security/simplification fix pass (see
[§8 This fix pass](#8-this-fix-pass) for what changed and why).

---

## 1. Architecture overview

```
React Native (Expo, JS)  ──►  Supabase Postgres (RLS + SECURITY DEFINER RPCs)
        │                              │
        │                              ├─ Deno Edge Functions (privileged, JWT-scoped)
        │                              │    ├─ change-password
        │                              │    ├─ change-email
        │                              │    ├─ delete-account
        │                              │    └─ notify-email-change  ──► SendGrid (not live yet)
        │
        └─ Static HTML pages (Netlify): password reset, email confirmation
```

- **Client**: React Native app (Expo SDK 54), no server of its own. Talks
  directly to Supabase (Postgres REST via `supabase-js`, Auth, Realtime not
  currently used, Edge Functions via `functions.invoke`).
- **Database**: Postgres on Supabase, with Row Level Security on every
  table (`auth.uid()`-scoped) and `SECURITY DEFINER` PL/pgSQL functions for
  anything that needs cross-row logic the client shouldn't be trusted with
  (`add_stamp`, `redeem_reward`, `get_current_stamps`).
- **Edge Functions** (Deno/TypeScript, deployed via Supabase CLI): handle
  operations where the client's own JWT isn't a strong enough guarantee —
  password/email changes and account deletion all re-verify the caller's
  *current password* server-side before doing anything, not just their JWT.
  Each function derives "who is calling" from the caller's own JWT via
  `requireUser()` (`supabase/functions/_shared/requireUser.ts`) — never
  from the request body — so no function can be used to act on someone
  else's account.
- **Static pages** (`netlify-deploy/`, hosted on Netlify): Supabase's
  email-based auth flows (password reset, email confirmation) require a
  webpage to land on, since the mobile app can't handle an email link
  directly. These are two plain HTML+JS files using the Supabase JS CDN
  build.
- **Email delivery**: SendGrid, for the one non-Supabase-native email this
  app sends (`notify-email-change`'s "your email is changing" notice to the
  old address). **Not live yet** — see §6.

---

## 2. File-by-file map

### `src/screens/` — one file per full screen or full-screen modal

| File | What it is |
|---|---|
| `SplashScreen.js` | 3-second branded splash shown on app launch and right after login |
| `AuthScreen.js` | Sign in / sign up, forgot-password modal, dial-code and country pickers |
| `HomeScreen.js` | Main tab: stamp progress, feedback carousel, event banner |
| `QRScreen.js` | "Scan Store QR" (camera) / "Show My Code" (own QR) tab |
| `EventsScreen.js` | Event/promo cards |
| `RewardsScreen.js` | Stamp history, reward redemption |
| `SettingsScreen.js` | Account settings hub — personal info, change email/password, links into the sub-screens below |
| `InboxScreen.js` | Notices list (from the `notices` table), long-press to dismiss |
| `EmailPreferencesScreen.js` | Marketing email opt-in toggles |
| `TrackingAnalyticsScreen.js` | Analytics opt-in toggle |
| `HelpScreen.js` | Static contact info |
| `TermsOfUseScreen.js` / `PrivacyStatementScreen.js` | Legal text — **unreviewed by a lawyer**, see §6 |
| `DeleteAccountScreen.js` | 2-step account deletion flow (reason → password confirm → delete) |

### `src/components/` — shared UI pieces

| File | What it is |
|---|---|
| `ModalScreen.js` | Shared full-screen-modal shell (back arrow + title + scrollable content) used by the 6 simple sub-screens above (EmailPreferences, TrackingAnalytics, Help, Terms, Privacy, DeleteAccount) |
| `SubmitButton.js` | Shared "button that shows a spinner while loading" used everywhere a form submits |
| `GenderPicker.js` | Shared gender-chip selector (signup form + Settings → Personal Info) |
| `CountryPickerModal.js` | Searchable country-list modal — doubles as the phone dial-code picker via its `searchDialCodes`/`showDialCode` props |
| `PasswordInput.js` | `TextInput` wrapper with a show/hide toggle |
| `StampGrid.js` | Renders the 10-slot (5+5) stamp progress grid |
| `Toast.js` | Global toast/snackbar, reads from `AppStateContext`'s `toast` state |

### `src/context/AppStateContext.js`

The single app-wide state provider. Holds the logged-in customer's profile,
stamps, rewards, notices, and preferences, and exposes every mutating
action (`scanStamp`, `useReward`, `updateProfile`, `changePassword`,
`changeEmail`, `deleteAccount`, etc.) as a function screens call. Loads
data once on login (`loadData()`), which also **creates the `customers` row
on first login** if one doesn't exist yet (reading signup fields out of
`session.user.user_metadata`).

### `src/constants/`

| File | What it is |
|---|---|
| `colors.js` | Brand color palette |
| `countries.js` | ~180-country list (ISO code, name, dial code, flag emoji) + `DEFAULT_COUNTRY` (GB) + `getCountryFlag(name)` helper |
| `gender.js` | The 4 gender options shown at signup / in Settings |
| `loyalty.js` | `STAMP_GOAL` (10) — **must match** the constant of the same name declared inside the `add_stamp` Postgres function (`reference/supabase-schema.sql` + the latest `reference/supabase-schema-additions-*.sql`). Two independent copies (client display vs. server enforcement) — if you ever change it, update both. There is no daily scan cap as of 2026-08-16 (`add_stamp` no longer checks one) — see §6. |
| `urls.js` | The Netlify `confirm-email` redirect URL used in Supabase's `emailRedirectTo` |

### `src/utils/date.js`

`todayLabel()` and `formatDate(dateish)` — the two date-formatting helpers
used across the app (stamp log dates, reward history, inbox notice dates).

### `src/lib/supabase.js`

Creates the single `supabase-js` client instance, reading
`EXPO_PUBLIC_SUPABASE_URL`/`EXPO_PUBLIC_SUPABASE_ANON_KEY` from `.env`.

### `supabase/functions/` — Deno Edge Functions

| Function | What it does |
|---|---|
| `_shared/requireUser.ts` | Not deployed on its own — shared helper imported by every function below. `requireUser(req)` derives the caller's identity from their JWT (401s if missing/invalid) and returns an admin (service-role) client for the privileged action. `reauthWithPassword(...)` verifies a password against the caller's own email using a **fresh**, unauthenticated client (never the caller's own JWT-scoped client). |
| `change-password` | Verifies `currentPassword` server-side, then updates the password via the admin API. |
| `change-email` | Verifies `currentPassword` server-side, then updates the email via the admin API **immediately** (no new-address confirmation click — see §6 for why, and the tradeoff). |
| `delete-account` | Verifies `currentPassword` server-side, logs the deletion reason (anonymously, no FK to the user), then hard-deletes the auth user. `customers`/`stamps`/`reward_redemptions`/`notice_dismissals` all cascade-delete via FK. |
| `notify-email-change` | Sends a "your account email is changing" notice to the caller's **old** email via SendGrid. Best-effort/non-blocking — the email change itself already succeeded by the time this runs. Currently returns `email_provider_not_configured` since `SENDGRID_API_KEY` isn't set yet (§6). |

### `reference/` — SQL schema files (historical, incremental)

`supabase-schema.sql` is the original base schema; every
`supabase-schema-additions-YYYY-MM-DD.sql` file after it is an incremental
migration, applied in date order. **These files are not a fully trustworthy
mirror of the live database** — see §7, read it before assuming a file
tells you the whole story. `BONBAB_PROJECT_MASTER.md` in this same
directory is a business-strategy planning document, **gitignored on
purpose** (not meant for this public-ish repo) — don't expect it to be
there in a fresh clone.

### `netlify-deploy/`

Two static HTML pages, each a self-contained file with inline CSS/JS using
the Supabase JS CDN build:
- `reset-password.html` — lands here from a Supabase password-reset email link.
- `confirm-email.html` — lands here from a signup-confirmation or
  email-change-confirmation link.

**Deploy quirk**: Netlify (as used here) is a drag-and-drop deploy of this
whole folder, and each deploy **replaces the entire site** — dragging just
one file wipes out the other. Always deploy the full `netlify-deploy/`
folder, never a single file from it.

---

## 3. Local dev setup

```bash
npm install
npx expo start          # or: npm run android / npm run ios
```

Requires a `.env` file at the repo root (gitignored, not included) with:
```
EXPO_PUBLIC_SUPABASE_URL=...
EXPO_PUBLIC_SUPABASE_ANON_KEY=...
```
(the anon/publishable key — safe to embed in a client, not a secret; get it
from the Supabase dashboard → Project Settings → API).

The project targets **Expo SDK 54 specifically** — Expo Go's supported SDK
version and this project's SDK must match, or you'll get a version
mismatch error on connect.

Real push notifications require a full **EAS development build**, not
Expo Go — Expo Go has not supported remote Android push since SDK 53.

---

## 4. Deploy runbook

### SQL migrations

No CLI-tracked `supabase/migrations/` folder exists in this project —
migrations are plain files under `reference/`, applied by hand. Two ways to
apply one against the live project (either works; the CLI method is faster
and was used for the 2026-08-16 migration):

```bash
# CLI (requires `npx supabase login` + `npx supabase link` once)
npx supabase db query --linked --file "reference/supabase-schema-additions-YYYY-MM-DD.sql"
```
or paste the file's contents into the Supabase Dashboard → SQL Editor and run it.

**Always check the Supabase project isn't paused first** (`npx supabase projects list` —
free-tier projects auto-pause after a period of inactivity and must be
resumed from the dashboard before any CLI/API call will work).

### Edge Functions

```bash
npx supabase functions deploy change-password change-email delete-account notify-email-change
```
(list only the functions you changed, or all of them — redeploying an
unchanged function is harmless).

### Mobile app builds (EAS)

```bash
npx eas-cli@latest build --platform android --profile development   # dev client, for testing on a real device
npx eas-cli@latest build --platform android --profile production    # store-ready build
npx eas-cli@latest submit --platform android                        # Play Store submission (not used yet — see §6)
```
iOS equivalents use `--platform ios`. Build profiles are defined in `eas.json`.

### Netlify static pages

Manually drag-and-drop the **entire** `netlify-deploy/` folder into the
Netlify site's deploy UI after editing either HTML file — see the deploy
quirk noted in §2. (A Netlify CLI exists and is installed via `npx netlify`,
but isn't logged in in the dev environment this doc was written in —
`npx netlify login` first if you want to script this instead.)

---

## 5. Secrets / environment variable inventory

**Never put actual values in this file or in git** — this table says where
each one lives, not what it is.

| Name | Where it lives | Used by |
|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` | `.env` (gitignored, local only) | Client app (`src/lib/supabase.js`) — safe to embed, these are public/anon-scoped |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Auto-injected by the Supabase Edge Function runtime — not set manually | All edge functions, via `Deno.env.get(...)` |
| `SENDGRID_API_KEY` | Supabase project secrets (`supabase secrets set` or Dashboard → Edge Functions → Secrets) | `notify-email-change` — **not currently set**, see §6 |
| `NOTIFY_FROM_ADDRESS` | Supabase project secrets (optional, defaults to `noreply@bonbab.com` in code) | `notify-email-change` |
| `GOOGLE_SERVICES_JSON` | EAS file env var (`eas env:set --type file`), visibility `secret` | Android push notifications (FCM) build-time config, referenced from `app.config.js` |
| EAS project ID / owner | `app.config.js` (`extra.eas.projectId`, `owner: "bonbab"`) — not secret, just config | Push token registration, EAS builds |

---

## 6. Known gaps / TODO

Pulled from the business master-plan doc (gitignored, not in this repo —
ask whoever owns the BONBAB relationship for the latest copy) as of
2026-08-16, plus residuals from the 2026-08-16 fix pass:

- **Social login (Google/Apple)** — not started. Required before Apple App
  Store submission per Apple policy.
- **App Store / Play Store submission** — not started (Apple Developer
  Program + Google Play Console registration both pending).
- **Terms of Use / Privacy Statement legal review** — both screens are
  explicitly flagged in-app as unreviewed templates. Needs an actual lawyer
  before public launch.
- **SendGrid domain verification** — DNS records handed to BONBAB's web
  agency for `bonbab.com` (managed on Wix), not yet confirmed live. Until
  this resolves, `notify-email-change` cannot actually send (returns
  `email_provider_not_configured`), and Supabase's own auth emails
  (signup confirm, password reset) run on Supabase's shared/rate-limited
  sender rather than a custom domain.
- **Square POS purchase-sync** — designed but blocked on an in-store
  hardware check (need to confirm the store's Square Register/Terminal
  setup can actually read a customer's QR via an external 2D scanner). Full
  plan at `C:\Users\HP\.claude\plans\fuzzy-stargazing-hamster.md`. That plan
  covers recording purchase history (with line-item quantities) via a
  Square webhook — it does **not** yet design a "award N stamps based on
  quantity purchased" flow; that needs separate design once the Phase 0
  hardware check passes.
- **No daily stamp cap** (removed 2026-08-16, permanent product decision) —
  `add_stamp` used to cap self-scans at 2/day; removed because it doesn't
  fit the planned POS-driven stamping model above. If you're touching
  `add_stamp` and wondering where the cap went, it's gone on purpose, see
  `reference/supabase-schema-additions-2026-08-16b.sql`.
- **`add_stamp`'s QR check is not truly forgery-proof** — the 2026-08-16
  fix requires the server to receive and validate the literal scanned QR
  text (closing the "call the RPC directly with no proof" hole), but that
  text is still a static string embedded in the client app bundle. A
  determined attacker who extracts it can still replay it. Real
  non-forgeability needs a server-issued, time-rotating code (e.g. printed
  and changed daily) — not implemented.
- **`change-email` applies immediately, no new-address confirmation** —
  a deliberate tradeoff made in the 2026-08-16 fix pass ("Option A"):
  since "Secure email change" is off in the Supabase dashboard and
  SendGrid can't deliver a second confirmation email yet anyway, the
  edge function applies the change right after verifying the caller's
  password, rather than requiring a click on a link sent to the new
  address. **Once SendGrid is live**, reconsider a double-opt-in flow and
  re-enable "Secure email change" as a compensating control.
- **`notify-email-change` has no dedicated rate limit** — low risk today
  since it's gated behind `change-email`'s own password reauth, but worth
  a proper limit (or a SendGrid key scoped separately from other
  transactional email) once SendGrid is live and abuse becomes a real cost
  concern.
- **No automated test suite** — verification for the 2026-08-16 fix pass
  was done via direct live-API testing against a disposable Supabase test
  account, a full Metro bundle export, and manual code review. If you're
  adding meaningful new logic, consider adding actual tests rather than
  relying on this pattern indefinitely.

---

## 7. Schema-drift warning

The `reference/*.sql` files are a **demonstrably incomplete** mirror of the
live database schema. Concretely: the base `reference/supabase-schema.sql`
contains no `GRANT` statements at all for the `customers`, `stamps`, or
`reward_redemptions` tables, yet the app has always depended on them being
grantable to the `authenticated` role — those grants were applied by hand
in the Supabase SQL Editor at some point and never captured back into a
committed file. Several later `.sql` addition files even reference a grant
"added on \[date\]" in a comment, with no corresponding executable
statement anywhere in git history.

**Practical implication**: before trusting these files as ground truth for
"what does the live schema actually allow," check the live Supabase
dashboard (Table Editor → a table → RLS/Policies, or
`information_schema`/`pg_catalog` queries via `supabase db query --linked`)
directly. When you add a new table or grant, write the `GRANT` statement
into the migration file explicitly (don't rely on it being inherited) —
this exact gap has caused real bugs before (see the RLS-vs-GRANT gotchas
in the project's session history if you have access to it).

---

## 8. This fix pass (2026-08-16)

A combined security + code-simplification pass, based on findings from two
automated scans (a multi-agent security scan and a code-simplification
pass) that were manually verified against the actual code before fixing.

**Security fixes** (see inline code comments at each site for detail):
- `add_stamp` now requires server-side proof of the scanned QR text (was
  fully client-trusted) and takes a per-customer advisory lock to close a
  daily-cap race condition.
- The demo "Staff Scanned" button in `QRScreen.js` is now stripped from
  non-dev builds (`__DEV__` guard) — it was a zero-effort free-stamp path
  in production.
- `netlify-deploy/reset-password.html`'s submit button is now gated on an
  actual Supabase `PASSWORD_RECOVERY` event (previously any lingering
  session in that browser could submit the form), and the page signs out
  after a successful reset instead of leaving a session in localStorage.
- Password changes, email changes, and account deletion are now verified
  server-side (new `change-password`/`change-email` edge functions;
  `delete-account` extended) — previously a stolen JWT alone was enough to
  change a password/email or delete an account with no password check.
- Member ID generation widened from 4 to 8 hex characters with real
  collision retry logic — the old version could silently and permanently
  break an account on a (rare but real) collision.
- Tightened `customers` table grants to column-level (a client could
  previously PATCH `member_id`/`created_at` on their own row); removed a
  pointless client-write grant on `account_deletion_feedback`; flipped
  marketing-email consent defaults to opt-in-false, matching what the
  Privacy Statement already claimed; HTML-escaped user-controlled values
  in the `notify-email-change` email body; stopped re-mirroring PII into
  the JWT-embedded `user_metadata` on every profile edit.

**Simplification** (net effect: -274 lines despite the security additions
above): extracted `ModalScreen`/`SubmitButton`/`GenderPicker` shared
components (removing 6x/5x/2x duplicated implementations), merged the
signup screen's separate dial-code picker into the shared
`CountryPickerModal`, centralized `STAMP_GOAL`/date-formatting/dead-code
that had drifted into 3-4 independent copies, and dropped a `useMemo` that
was duplicating the context's entire key list for no real benefit.

**Verification performed**: SQL-level checks against the live database
(function signature, grants, column defaults), full live-API tests against
a disposable Supabase test account exercising every changed auth flow
(including two concurrent `add_stamp` calls to confirm the race-condition
fix), and a full Metro bundle export (1433 modules, zero errors) to
confirm every new file/import resolves correctly. Not covered: a real
on-device QA pass, and confirming the `__DEV__` guard on the demo button
actually strips from an EAS production build (only confirmable with an
actual production-profile build, not a dev-mode run).
