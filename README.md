# Weber Store

```
weber-store/
├── frontend/   Next.js 16 + Tailwind storefront  → http://localhost:3000
├── backend/    Express + MongoDB Atlas API       → http://localhost:5000
└── admin/      Admin portal (React + Vite)       → http://localhost:3001
```

Each folder is a complete project on its own and is deployed on its own host.

The storefront calls `/api/*`, which Next.js proxies to the backend (`frontend/next.config.ts`
rewrites + `BACKEND_URL`), so both servers must be running. The admin portal talks to the
same API.

## First-time setup

```bash
npm run setup        # installs backend/, frontend/ and admin/ dependencies
```

Then open `backend/.env` and add your Atlas connection string:

```
MONGODB_URI=mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/weber_store?retryWrites=true&w=majority
```

All other keys are already filled in (`SMTP_*`, `APP_OPENAI_API_KEY`, …). `backend/.env.example`
lists every variable and what it does.

Three checks you can run from `backend/`:

| Command | Checks |
| --- | --- |
| `npm run check:email` | Sends one test email with the SMTP settings |
| `npm run check:cloudinary` | Uploads and deletes a test image (payment proofs + product pictures) |
| `npm run seed:admin -- you@example.com` | Creates an admin portal account and prints its password |

The bank / JazzCash / Binance receiving details shown on the payment page are already
seeded; to change them, edit `backend/scripts/seed-payment-settings.mjs` and run
`npm run seed:payment-settings` once.

## Run

Start each part in its own terminal. From the root:

```bash
npm run dev:backend     # terminal 1 → http://localhost:5000
npm run dev:frontend    # terminal 2 → http://localhost:3000
npm run dev:admin       # terminal 3 → http://localhost:3001
```

The same commands work inside the folders (`cd backend` → `npm run dev`, …), which is how
each one runs on its own host. API health: http://localhost:5000/api/health (`"db": true`).

> `ECONNREFUSED localhost:5000` in the frontend terminal only means the backend is not
> running — start it and the error goes away.
>
> If the backend ever prints `Cannot reach MongoDB`, no restart is needed: the API stays up,
> reconnects by itself, and answers `503 The database is temporarily unreachable` meanwhile.
> The storefront keeps showing the catalogue that ships in code.

## Where the data lives

- **Products and prices — MongoDB, managed in the admin portal.** The first time the API
  starts with an empty database it copies in the catalogue from `frontend/src/data/catalogue.ts`
  (products 101–180). From then on the portal is the way to change products; the API charges
  exactly what the portal shows, and the storefront refreshes itself within seconds of every
  change (and on its own within about 30 seconds). The file stays as the fallback for
  whenever the database is unreachable.
- **Orders, payment proofs, resellers, reviews, admin accounts, payment receiving details** —
  MongoDB Atlas. Orders and products are managed in the admin portal; the rest through the
  admin endpoints in `backend/README.md`.

## Admin portal

Sign in with an admin account (create one with `npm run seed:admin`, see above):

- **Orders** — the live list of orders (refreshes every 10 s), with the customer's payment
  details and screenshot, and a status dropdown per order. Setting an order to *Payment
  verified / rejected / more information needed* also emails the customer.
- **Inventory** — add, edit, hide and delete products: prices, descriptions, features,
  activation notes and a picture (stored on Cloudinary).

## Deploying

- **Storefront → Vercel.** Import the repository with *Root Directory* set to `frontend`.
  Dependencies are installed with npm from `frontend/package-lock.json` — do not add a
  `pnpm-lock.yaml` or `yarn.lock` there, or Vercel switches package manager and the build fails.
  In *Project → Settings → Environment Variables* set `BACKEND_URL=<hosted backend URL>`
  **before deploying**: the `/api/*` proxy target is fixed at build time. Set
  `REVALIDATE_SECRET` there too (same value as in `backend/.env`) so the API can refresh the
  pages after a product changes.
- **Backend → any Node host** (Hostinger, Render, Railway, …): Node 24, install with `npm install`,
  start with `npm start`, and set the keys from `backend/README.md` — including its `SITE_URL`,
  which must point at the storefront.
- **Admin portal →** either let the API serve it (run `npm run build` in `admin/` once; it
  appears at `<API origin>/admin`) or host `admin/` as a static site — see `admin/README.md`.
- **Images are stored directly in git.** Figma's export routed them through Git LFS, which left
  130-byte pointer files in the repository, so every PNG/JPG was broken on Vercel.
  `frontend/.gitattributes` disables LFS for them — keep it. A quick check:
  `git grep --cached -l "git-lfs.github.com/spec"` must print nothing. The site images are
  WebP sized to what the page displays (one PNG is kept for social-share previews only).

Until the backend is hosted, the deployed storefront renders fine (with the catalogue from
code) but every form and action that calls `/api/*` fails.
