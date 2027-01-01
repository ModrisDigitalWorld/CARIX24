# Carix24 Admin Panel
React 18 + Vite + TypeScript + Tailwind + Redux Toolkit (RTK Query) + React Router + React Hook Form + Zod.

```
cp .env.example .env     # set VITE_API_URL
npm install
npm run dev              # http://localhost:5174
npm run build
```
Backend contract: see "Carix24 – Complete Application Documentation", section 9. List endpoints return
`{ success, message, data: [...], meta: { page, pageSize, total } }`; login returns `data: { token, user: { id, name, email, role, permissions[] } }`.
To add a module, append one entry to `src/config/resources.ts`.
Security: permission checks here only hide UI; the API must enforce them. Allow this origin in the backend CORS list.

## Deploying
Static single-page app. Build with `npm run build` (set `VITE_API_URL` to the production API, e.g. `https://www.your-domain/api/v1/admin`) and host `dist/` on Vercel/Netlify.
`vercel.json` adds the SPA fallback and security headers (CSP, no framing, HSTS). Serve it on its own https domain and put that exact origin in the backend's `ADMIN_ORIGIN`.
The panel only hides things the user lacks permission for; the API enforces every permission again on the server.

## Pages added in this phase
Vehicle review now includes the inspection form; CMS editor (`/cms/:id`), roles editor (`/roles/:id`), staff invites, notification broadcast, SEO overrides, Reports (`/reports`), and the ticket thread view.
