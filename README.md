# Weber Store

```
weber-store/
├── frontend/   Next.js 16 storefront            → http://localhost:3000
├── backend/    Store API (Express + MongoDB)    → http://localhost:5000
└── admin/      Admin portal: UI + its own API   → http://localhost:3001 (UI) · :5001 (API)
```

Three independent projects, each deployed on its own host — and all reading the **same
MongoDB Atlas database**, so a product changed in the admin portal is on the store within
seconds.

- The storefront calls `/api/*`, which Next.js proxies to the store backend
  (`frontend/next.config.ts` rewrites + `BACKEND_URL`).
- The admin portal (`admin/`) carries its **own small API server** (`admin/server/`) — it
  has the admin endpoints, signs in admins and uploads pictures. In development one
  command runs both halves; in production they deploy together as one Vercel project
  (`admin/api/index.js` + the built UI), so the portal's session cookie stays same-origin.
- The files the two servers share (models, env, email, auth helpers …) are kept identical
  by a script: change them in `backend/src`, then run `npm run sync:admin-server` in
  `backend/`. `admin/server` is committed, so the Vercel deployment needs no build tricks.

## First-time setup

```bash
npm run setup        # installs backend/, frontend/ and admin/ dependencies
```

Then fill in the `.env` files (each folder has a `.env.example` explaining every key):

- `backend/.env` — `MONGODB_URI` plus the store's keys (already filled in).
- `admin/.env` — the **same `MONGODB_URI`**, its own `JWT_SECRET`/`ADMIN_SECRET`, the
  SMTP + Cloudinary keys, `SITE_URL` (the storefront's URL) and `REVALIDATE_SECRET`
  (same value as in `frontend/.env`).

Checks (from their folders): `npm run check:email`, `npm run check:cloudinary`.

## Run

One terminal per project:

```bash
npm run dev:backend     # → http://localhost:5000
npm run dev:frontend    # → http://localhost:3000
npm run dev:admin       # → portal http://localhost:3001 · its API http://localhost:5001
```

`dev:admin` starts the portal and its API together (`admin/dev.mjs`). API health:
`/api/health` on either port.

> If the store backend prints `Cannot reach MongoDB`, it stays up and reconnects by
> itself; the storefront then shows the catalogue that ships in code.

## Where the data lives

- **Products and prices — MongoDB, managed in the admin portal.** The store backend
  copies the catalogue from `frontend/src/data/catalogue.ts` into an empty database on
  first start; from then on the portal is the way to change products. The store API
  charges exactly what the portal shows (its catalogue cache refreshes within 20 s), and
  the storefront refreshes its pages right after every portal change
  (`REVALIDATE_SECRET`).
- **Orders, payment proofs, resellers, reviews, admin accounts, payment receiving
  details** — MongoDB Atlas.

## Deploying

- **Admin portal → Vercel** (free tier is enough). One project: Root Directory `admin`,
  framework Vite (build `npm run build`, output `dist`). Set its env vars
  (`admin/.env.example` lists them all) and deploy — the portal UI is served as static
  files and `vercel.json` routes `/api/*` to `admin/api/index.js`.
- **Storefront → Vercel or Hostinger.** Root Directory `frontend`, set `BACKEND_URL`
  (the hosted store backend) and `REVALIDATE_SECRET` **before deploying**.
- **Store backend → any Node host** (Hostinger, Render, Railway, …): Node 24,
  `npm install` + `npm start`, keys from `backend/README.md`. Its `SITE_URL` must point
  at the storefront. (The admin portal does **not** run from this project any more.)
- **Images are stored directly in git** — `frontend/.gitattributes` keeps Git LFS away
  from them; keep it.

Until the store backend is hosted, the deployed storefront renders fine (with the
catalogue from code) but every form and action that calls `/api/*` fails.
