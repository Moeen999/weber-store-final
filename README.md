# Weber Store

```
weber-store/
├── frontend/   Next.js 16 + Tailwind storefront  → http://localhost:3000
└── backend/    Express + MongoDB Atlas API       → http://localhost:5000
```

Each folder is a complete project on its own and is deployed on its own host.

The storefront calls `/api/*`, which Next.js proxies to the backend (`frontend/next.config.ts`
rewrites + `BACKEND_URL`), so both servers must be running.

## First-time setup

```bash
npm run setup        # installs backend/ and frontend/ dependencies
```

Then open `backend/.env` and add your Atlas connection string:

```
MONGODB_URI=mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/weber_store?retryWrites=true&w=majority
```

All other keys are already filled in (`RESEND_*`, `APP_OPENAI_API_KEY`, …). See
`backend/README.md` for every variable and what it does.

The bank / JazzCash / Binance receiving details shown on the payment page live in the
database. They are already seeded; to change them, edit `backend/scripts/seed-payment-settings.mjs`
and run it once:

```bash
cd backend
npm run seed:payment-settings
```

Payment screenshots that customers upload are stored on Cloudinary. Put the three Cloudinary
keys on the empty `CLOUDINARY_*` lines in `backend/.env`, then confirm them with:

```bash
cd backend
npm run check:cloudinary
```

## Run

Start the frontend and the backend in separate terminals. From the root:

```bash
npm run dev:backend     # terminal 1 → http://localhost:5000
npm run dev:frontend    # terminal 2 → http://localhost:3000
```

The same two commands work inside the folders (`cd backend` → `npm run dev`,
`cd frontend` → `npm run dev`), which is how each one runs on its own host.
API health: http://localhost:5000/api/health (`"db": true` once `MONGODB_URI` is set).

> `ECONNREFUSED localhost:5000` in the frontend terminal only means the backend is not
> running — start it and the error goes away.
>
> If the backend ever prints `Cannot reach MongoDB`, no restart is needed: the API stays up,
> reconnects by itself, and answers `503 The database is temporarily unreachable` meanwhile.
> If it keeps happening, the line right below it says what to check (internet connection and
> DNS, or Atlas → Network Access).

## Deploying

- **Storefront → Vercel.** Import the repository with *Root Directory* set to `frontend`.
  Dependencies are installed with npm from `frontend/package-lock.json` — do not add a
  `pnpm-lock.yaml` or `yarn.lock` there, or Vercel switches package manager and the build fails.
  In *Project → Settings → Environment Variables* set `BACKEND_URL=<hosted backend URL>`
  **before deploying**: the `/api/*` proxy target is fixed at build time.
- **Images are stored directly in git.** Figma's export routed them through Git LFS, which left
  130-byte pointer files in the repository, so every PNG/JPG was broken on Vercel.
  `frontend/.gitattributes` disables LFS for them — keep it. A quick check:
  `git grep --cached -l "git-lfs.github.com/spec"` must print nothing. The site images are
  WebP sized to what the page displays (one PNG is kept for social-share previews only).
- **Backend → any Node host** (Hostinger, Render, Railway, …): Node 24, install with `npm install`,
  start with `npm start`, and set the keys from `backend/README.md` — including its `SITE_URL`,
  which must point at the storefront.

Until the backend is hosted, the deployed storefront renders fine but every form and action
that calls `/api/*` fails.

## Where the data lives

- **Products and prices** — code, in `frontend/src/data/catalogue.ts` (unchanged). The backend
  imports the same file, so the API always charges exactly what the storefront shows.
- **Orders, payment proofs, resellers, reviews, payment receiving details** — MongoDB Atlas.
  These are created through the website and managed with the admin endpoints in
  `backend/README.md`.
