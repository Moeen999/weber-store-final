# Weber Store

```
weber-store/
├── frontend/       Next.js 16 storefront             → http://localhost:3000
├── backend/        Store API (Express + MongoDB)     → http://localhost:5000
├── admin/          Admin portal — the UI only (React + Vite) → http://localhost:3001
└── admin-backend/  Admin API (Express + MongoDB)     → http://localhost:5001
```

Four independent projects, each with its own `package.json`, `.env` and deployment.
The two APIs read the **same MongoDB Atlas database**, so a product changed in the admin
portal is on the store within seconds.

```
storefront ─► frontend (:3000) ─/api/*─► backend (:5000) ──────────────┐
                                                                       ├─► MongoDB Atlas
admin portal ─► admin (:3001) ─/api/*─► admin-backend (:5001) ─────────┘
```

- The storefront calls `/api/*`, which Next.js forwards to the store backend
  (`frontend/next.config.ts` + `BACKEND_URL`).
- The admin portal calls `/api/admin/*`. In development the Vite dev server forwards
  `/api` to `admin-backend`; in production it calls the admin API's own address
  (`VITE_API_URL`). The admin API has **all** admin features: sign-in, inventory and
  pictures, orders and payment proofs, resellers, quotations, reviews, receiving details.
- The store API has no admin endpoints, and the admin API serves no pages.

## First-time setup

```bash
npm run setup        # installs backend/, frontend/, admin/ and admin-backend/ dependencies
```

Then fill in the `.env` files (each folder has a `.env.example` explaining every key):

- `backend/.env` — `MONGODB_URI` plus the store's keys.
- `admin-backend/.env` — the **same `MONGODB_URI`**, its own `JWT_SECRET`/`ADMIN_SECRET`,
  the SMTP + Cloudinary keys, `SITE_URL` (the storefront's URL) and `REVALIDATE_SECRET`
  (same value as in `frontend/.env`).
- `admin/.env` — nothing to set for development (`VITE_API_URL` stays empty).

Checks (from `backend/`): `npm run check:email`, `npm run check:cloudinary`.

## Run

One terminal per project:

```bash
npm run dev:backend      # → http://localhost:5000
npm run dev:frontend     # → http://localhost:3000
npm run dev:admin-api    # → http://localhost:5001
npm run dev:admin        # → http://localhost:3001
```

API health: `/api/health` on either API.

> If an API prints `Cannot reach MongoDB`, it stays up and reconnects by itself; the
> storefront then shows the catalogue that ships in code.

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

- **Admin API → Vercel.** New project, Root Directory `admin-backend`, Framework Preset
  *Other*. Keys: see `admin-backend/README.md`. Check
  `https://<project>.vercel.app/api/health` after deploying.
- **Admin portal → Vercel.** Root Directory `admin`, framework Vite. One key:
  `VITE_API_URL` = the admin API's address. Then set `CORS_ORIGIN` on the admin API to
  the portal's address.
- **Storefront → Vercel or Hostinger.** Root Directory `frontend`, set `BACKEND_URL`
  (the hosted store backend) and `REVALIDATE_SECRET` **before deploying**.
- **Store backend → Vercel (for testing).** New project, Root Directory `backend`,
  Framework Preset *Other*. Keys: see `backend/README.md` (the same as the local
  `backend/.env`). Then set the storefront's `BACKEND_URL` to its address and redeploy
  the storefront. It also runs on any host with Node 24: `npm install` + `npm start`.
- **Images are stored directly in git** — `frontend/.gitattributes` keeps Git LFS away
  from them; keep it.

Until the store backend is hosted, the deployed storefront renders fine (with the
catalogue from code) but every form and action that calls `/api/*` fails.
