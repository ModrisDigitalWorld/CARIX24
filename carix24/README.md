# Carix24 backend – foundation, core schema, admin login/stats/vehicles

Setup
1. `cp .env.example .env.local` and fill values (DATABASE_URL from Supabase, a 32+ char JWT_SECRET, SEED_ADMIN_*).
2. `npm install`
3. `npm run db:generate && npm run db:migrate`
4. `npm run db:seed`   (permissions, roles, one super admin)
5. `npm run dev`  → API at http://localhost:3000/api/v1/admin/*  (admin panel: set VITE_API_URL to that base)

Endpoints: POST /auth/login · GET /dashboard/stats · GET /vehicles · PATCH|DELETE /vehicles/:id
Login: generic error messages, 5 failures = 15-minute lock, audit entry on success.

Not yet done: other admin modules (users, bookings, purchase requests, catalog, ...), RLS SQL policies, ~30 remaining tables
(sellers, dealers, documents, inspections, support, CMS, SEO...), rate limiting, tests. Public site APIs are not started.

## Authentication (built)
Email + password registration for buyer / seller / dealer, login with lockout (5 fails = 15 min) and DB-backed rate limits, httpOnly 7-day session cookie
(audience "web"; admin API tokens use audience "admin" so they cannot be swapped), phone OTP verification (MSG91; without keys the code prints to the
server console in development only), role-gated routes (`proxy.ts` coarse check + `requireUser()` authoritative DB check), logout, open-redirect guard.
Run `npm run db:migrate && npm run db:seed` first: registration needs the buyer/seller/dealer roles.
Not yet: Google sign-in, email verification (Resend), password reset, tests that hit a real database.

## Buyer journey (built)
`/cars/[slug]` (gallery, specs, features, EMI calculator, similar cars, JSON-LD, canonical/OG), favorites, test-drive booking (IST slots, 3h–60d window),
purchase requests, buyer dashboard (overview, favorites, test drives, purchase requests, cancel actions). Duplicate open bookings/requests are blocked by partial unique indexes.
Seller/owner details are never selected for public pages.

## Tests
`npm test` runs 82 tests: pure units plus integration tests that run the real migrations and SQL on embedded PostgreSQL (PGlite): registration, login lockout,
OTP, search filters/sorting/paging, details privacy, approval transaction, favorites, bookings, purchase requests. Mutation-checked: removing a filter, the own-listing guard,
or leaking the owner id makes tests fail. Still missing: component tests (React Testing Library), Playwright end-to-end, tests against Supabase itself (RLS).

## Sell flow, owner dashboards, admin APIs (built)
- `/sell-car` (public landing) and `/sell-car/new?draft=<id>` (6-step wizard, server-side drafts, one draft row per listing).
- Photos: browser uploads straight to Cloudinary with a server-signed request (folder and allowed formats are part of the signature); the server then verifies the asset exists and lives under `carix24/vehicles/<vehicle-id>/<category>/`.
- Documents: server route validates the real file type (magic bytes: PDF/JPG/PNG), max 4 MB (serverless body limit), stores it in a private Supabase bucket; staff open it through a 5-minute signed link.
- Submit validates everything (registration number format, year order, required photos and RC) and creates a Pending vehicle in one transaction.
- Seller/dealer dashboards: drafts, status tabs, views / purchase requests / test drives per car, rejection notes, withdraw.
- Admin API (`/api/v1/admin/...`): users, bookings (confirm / reschedule / cancel), purchase requests (assign, progress, complete = car sold + transaction record + competing requests/bookings cancelled),
  brands / models / variants / hubs, dealer + seller verification, audit logs, vehicle review (owner contact, signed document links) and listing settings (price, badge, highlight, featured).
- Not wired to a real Cloudinary/Supabase account yet: set CLOUDINARY_* and SUPABASE_* in `.env.local`; those two HTTP adapters are untested against the live services.

## Notifications, email and support (built)
- In-app notifications (`/notifications`, header bell with unread count) are written in the SAME database transaction as the change that caused them, so a rolled-back change never leaves a stray notification.
  Emails (Resend) are sent only after commit, only for important events (listing decisions, test-drive changes, purchase outcomes, support replies), and a failed email never fails the workflow.
- Staff are notified by permission (e.g. only people holding `vehicles.approve` hear about new listings); suspended accounts are skipped.
- Support: `/support` (tickets and complaints, per-user privacy), staff replies from the admin panel's Tickets and Complaints pages (thread view, reply, close, priority).
- Set `RESEND_API_KEY` and `RESEND_FROM` (a verified sender) to enable email; without them emails are skipped silently.

## Password reset, environment checks, health, RLS, CI (built)
- Forgot/reset password (`/forgot-password`, `/reset-password`): 256-bit single-use token, only its SHA-256 hash is stored, 30-minute expiry, same response whether or not the email exists, per-account and per-IP limits.
  Resetting clears any lockout, invalidates other reset links, and signs out every session issued before the change (website cookies and admin tokens).
- `instrumentation.ts` + `lib/env.ts`: in production a missing or malformed setting makes every request fail with HTTP 500 and the log names the variable (never the value).
- `GET /api/health`: `{"status":"ok"}` or 503 `{"status":"degraded"}`; no error details.
- Migration `0006_enable_rls.sql` turns on Row Level Security (no policies) for every table so Supabase's public API can read nothing; `tests/integration4.test.ts` fails if a new table forgets it.
- `.github/workflows/ci.yml` (typecheck, tests, build) and `migrate.yml` (manual, reviewer-approved migrations). See `DEPLOYMENT.md` and `CONTRIBUTING.md`.

## Remaining features added in this phase
Quality (inspection) reports and 360° view; CMS pages and SEO overrides (admin-editable); roles editor, custom roles and staff invites; in-app broadcast; analytics report;
Google sign-in (authorization code + PKCE, ID token verified; an unverified local account with the same email loses its password on first Google link); email verification (required before submitting a listing);
edit-after-submission (rejected / correction-requested / pending / withdrawn listings); dealer CSV import/export and bulk withdraw. 207 unit + integration tests; the browser suite lives in `../carix24-e2e` (31 tests).
