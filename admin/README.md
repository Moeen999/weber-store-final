# Weber Store — Admin portal

The store owner's back office: **Orders** (live list, change the status) and
**Inventory** (add, edit, hide and delete products, pictures on Cloudinary). Nothing
else, on purpose.

It is a **complete self-contained project** — the UI and the small API server it talks
to — sharing the store's MongoDB database:

```
admin/
├── src/            portal UI (React + Vite)
├── server/         the portal's API server (Express) — admin endpoints, sign-in, uploads
│   ├── controllers/, routes/, app.js, server.js, api/index.js (Vercel entry)
│   ├── models/, lib/, middleware/, config/   ← mirrored from backend/src by a script
│   └── data/artwork.json                     ← the store's built-in product logos
├── scripts/seed-admin.mjs                     ← creates admin accounts
├── api/index.js                               ← Vercel function (/api/*)
└── dev.mjs                                    ← runs UI (:3001) + API (:5001) together
```

`server/` models and helpers are **mirrors of `backend/src`** — change them there and run
`npm run sync:admin-server` (in `backend/`); the mirrors are committed so Vercel needs no
extra build steps.

## Run it (development)

```bash
npm run dev        # → portal http://localhost:3001 · API http://localhost:5001
```

The store backend does not need to run for the portal to work — only the database does.

## Accounts

No sign-up page. From `admin/`:

```bash
npm run seed:admin -- owner@example.com                  # prints a generated password (once)
npm run seed:admin -- owner@example.com "new-password"   # sets or resets the password
```

## Deploy to Vercel (free)

One project for UI + API, so the session cookie stays same-origin:

1. Import the repo, **Root Directory `admin`** — Vercel detects Vite (build `npm run build`,
   output `dist`).
2. Set the env vars from `admin/.env.example`: the **same `MONGODB_URI`** as the store,
   its own `JWT_SECRET` and `ADMIN_SECRET`, `SMTP_*`/`MAIL_FROM`/`NOTIFY_EMAIL`,
   `CLOUDINARY_*`, `SITE_URL` = the storefront's public URL, `REVALIDATE_SECRET` (same
   value as in `frontend/.env`), `ADMIN_COOKIE_SAMESITE=strict`.
3. Deploy. The portal lives at the project URL; `vercel.json` routes `/api/*` to
   `admin/api/index.js`. Picture uploads stay under 4 MB because of Vercel's 4.5 MB
   request limit.

> If the site ever shows a white page, the deployment is still using an old build that
> referenced `/admin/assets/…` — redeploy with the current build (assets are referenced
> from the root `/assets/…`).

## Local production mode

```bash
npm run build && npm run start     # → serves UI + API on http://localhost:5001
```
