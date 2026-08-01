# BONBAB Loyalty App

A digital loyalty app built for **BONBAB**, a Korean takeaway restaurant at 60 Fleet St, London — commissioned to replace their paper stamp-card system with a mobile app for stamp collection, reward redemption, and customer communication.

Built end-to-end (mobile client + backend + auth flows + transactional data model) as a solo engineering engagement, from requirements gathering with the restaurant owner through to a production-ready Supabase backend.

## What it does

- **QR-based stamp collection** — customers scan an in-store QR code to collect stamps toward a free item, with a server-enforced daily cap to prevent abuse
- **Reward redemption** — tracks stamp cycles and redemption history per customer
- **Push notifications** — Expo push tokens registered per device for reward/event alerts
- **Events & inbox** — in-app notices (promotions, announcements) with per-user dismissal state
- **Account & privacy controls** — email/password auth, in-app email change (with a security notice sent to the old address), self-service account deletion, granular email/analytics opt-in preferences
- **Legal/compliance screens** — Terms of Use, Privacy Statement, Tracking & Analytics disclosure

## Architecture

```
React Native (Expo)  ──►  Supabase Postgres (RLS + RPC)
        │                        │
        │                        ├─ Deno Edge Functions (privileged ops)
        │                        │    ├─ delete-account   (self-service, JWT-scoped)
        │                        │    └─ notify-email-change (→ SendGrid)
        │
        └─ Static auth pages (Netlify): password reset, email confirmation
```

**Why this shape:**
- **Business logic lives in Postgres, not the client.** Stamp-adding and reward redemption are `SECURITY DEFINER` PL/pgSQL functions (`add_stamp`, `redeem_reward`) that atomically validate the daily cap and stamp goal server-side — a client can't forge a stamp or redeem past its own state, since the check-then-insert happens in a single transaction.
- **Row Level Security** on every table scopes all reads/writes to `auth.uid()`, so per-user data isolation is enforced at the database layer, not just in app code.
- **Edge Functions handle privileged/irreversible operations** (deleting a user, emailing a security notice) so the service-role key never ships to the client. Each function re-derives the acting user from their own JWT rather than trusting a request body — a delete or notify call can only ever target the caller's own account.

## Tech stack

| Layer | Technology |
|---|---|
| Mobile client | React Native, Expo (v54), React Navigation |
| Backend | Supabase (Postgres, Auth, Row Level Security, Edge Functions) |
| Edge Functions | Deno, TypeScript |
| Email | SendGrid |
| Auth redirect pages | Static HTML, deployed on Netlify |
| Language | JavaScript (app), TypeScript (edge functions) |

## Repo layout

```
src/
  screens/       screen components (Home, QR scan, Events, Rewards, Settings, Auth, ...)
  components/    shared UI components
  context/       app-wide state (AppStateContext — auth session, stamps, rewards, preferences)
  lib/           Supabase client
  constants/     colors, country list, URLs
supabase/
  functions/     Deno edge functions (delete-account, notify-email-change)
netlify-deploy/   static pages for password reset / email confirmation redirects
reference/        SQL schema history
```
