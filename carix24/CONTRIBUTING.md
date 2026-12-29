# Contributing
1. Branch from `main`; keep changes small and focused.
2. `npm run typecheck && npm test && npm run build` must pass. The build matters: it catches Next.js rules (e.g. server actions must be `async function` declarations) that tests cannot.
3. New table? Add it to `db/schema.ts`, run `npm run db:generate`, and add `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` to the migration (`tests/rls.test.ts` enforces this).
4. Every user input goes through a Zod schema; every privileged action checks permission on the server (`requirePermission` / `requireUser`), never only in the UI.
5. Public pages must select explicit columns. Never return owner contact details, registration numbers or document paths to buyers.
6. Write a test for the behaviour, and prove it can fail (temporarily break the code and watch it go red).
7. Never commit secrets. Use `.env.local` (git-ignored) and the hosting provider's secret store.
