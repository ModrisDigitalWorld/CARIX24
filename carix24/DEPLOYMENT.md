# Deploying Carix24

## Environments
Use three separate sets of accounts so a mistake in staging can never touch customer data:
**development** (local, `.env.local`), **staging** (preview deployments + a separate Supabase project and Cloudinary folder/account), **production**.

## One-time setup
1. **Supabase**: create a project in the Mumbai region. Create a **private** Storage bucket named `vehicle-documents` (do not enable public access).
   Copy the *pooled* connection string (port 6543) to `DATABASE_URL` and the *direct* one (port 5432) to `DATABASE_MIGRATION_URL`.
2. **Migrations**: `npm run db:migrate` (or the "Database migrate" GitHub workflow, which needs a reviewer's approval), then `npm run db:seed` once to create roles, permissions and the first super admin.
   Change that password immediately after first login; the seed password should never be reused.
3. **Cloudinary**: create a product environment; set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. Uploads are signed by the server; no upload preset is required.
4. **Resend**: verify your sending domain (SPF + DKIM) and set `RESEND_API_KEY` and `RESEND_FROM`.
5. **MSG91**: create an OTP template; set `MSG91_AUTH_KEY` and `MSG91_TEMPLATE_ID`.
6. **Vercel**: import the repository (region is pinned to Mumbai in `vercel.json`). Add every variable below. Deploy the admin panel as a second project (static, see its README).

## Environment variables (production)
| Variable | Notes |
|---|---|
| `DATABASE_URL` | Pooled Supabase connection (serverless friendly) |
| `DATABASE_MIGRATION_URL` | Direct connection, used only by migrations |
| `JWT_SECRET` | 32+ random characters; rotating it logs everyone out |
| `NEXT_PUBLIC_SITE_URL` | Public https URL of the website |
| `ADMIN_ORIGIN` | https URL of the admin panel (CORS allow-list) |
| `CLOUDINARY_*`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DOCS_BUCKET` | Media and private documents |
| `RESEND_API_KEY`, `RESEND_FROM` | Email |
| `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID` | SMS OTP |
| `NEXT_PUBLIC_SUPPORT_PHONE` | Optional; shows the "Call Us" button |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional; enables "Continue with Google". Add `<site url>/api/auth/google/callback` as an authorised redirect URI in Google Cloud |

`NEXT_PUBLIC_*` values are fixed at **build time**: changing the site URL means rebuilding, not just restarting.

The server validates these at start-up (`instrumentation.ts`). In production a missing or malformed value stops the deployment and the log names the variable (never its value).
The service-role key must exist only in server-side environment variables.

## Client IP and rate limits
Registration, login, password-reset and similar limits are keyed on the client IP taken from the `x-forwarded-for` header. Vercel sets this correctly. If you ever self-host, put the app behind a proxy that
**overwrites** that header, otherwise a visitor can spoof it to dodge the limits. Per-account limits (OTP, password reset, tickets) do not depend on it.

## Release process
1. Pull request -> CI (typecheck, tests, build) must be green.
2. Merge to `main` -> Vercel deploys. Preview deployments use the staging variables.
3. Run migrations *before* promoting code that needs them. Make every migration backwards compatible (add columns/tables first, remove old ones in a later release: "expand then contract").
4. Check `GET /api/health` returns `{"status":"ok"}`; point an uptime monitor at it.

## Rollback
- **Code**: Vercel -> Deployments -> "Instant Rollback" to the previous deployment (seconds).
- **Database**: migrations are forward-only. Because they are backwards compatible, rolling code back is safe. If a migration itself is faulty, restore from backup into a new project and cut over, or write a corrective migration.

## Backups
Enable Supabase daily backups and Point-in-Time Recovery (paid plans). Additionally take a monthly `pg_dump` to storage outside Supabase and **test a restore** each quarter. Cloudinary photos can be re-uploaded by owners; private documents live in the Supabase bucket, so include it in your backup plan.

## Monitoring and logging
Vercel logs show server errors (the app logs failures with `console.error` and never returns raw database errors to users). Add an error tracker such as Sentry and an uptime monitor on `/api/health` before launch; neither is wired in yet.

## Security checklist before go-live
- [ ] `npm test` is green (it fails if any table lacks Row Level Security) and the end-to-end suite (`carix24-e2e`) is green.
- [ ] One manual pass on staging with the REAL Cloudinary, Supabase, Resend, MSG91 and Google credentials: the automated tests use faithful fakes for these.
- [ ] Seed admin password changed; staff accounts use unique passwords; real staff roles created (not everyone super admin).
- [ ] `ADMIN_ORIGIN` is the exact admin URL; admin panel served over https on its own domain.
- [ ] Supabase bucket is private; no public policies exist on any table.
- [ ] Legal pages reviewed by a lawyer.
- [ ] A restore from backup has been rehearsed.
