# Weber Store — Admin API

The admin portal's API: sign-in, inventory (products and their pictures), orders and
payment proofs, resellers, bulk quotations, reviews, payment receiving details.
Express 4 + Mongoose, ES modules. It serves no pages — the portal (`admin/`) is its own
project.

```
admin portal (admin/)  ──►  this API  ──►  MongoDB Atlas  ◄──  store API (backend/)
```

It uses **the same database as the store API** (`backend/`): it writes the collections
the store reads, so `server/models/` must stay compatible with `backend/src/models/` —
when a schema changes, change it in both projects.

```
admin-backend/
├── server.js           local start (`npm run dev` / `npm start`)
├── api/index.js        Vercel entry (vercel.json sends every request here)
├── server/
│   ├── app.js          Express app: CORS, JSON, admin session
│   ├── routes/         all /api/admin/* routes
│   ├── controllers/    sign-in, catalogue (products), everything else
│   ├── services/       alerts (email/Telegram), storage (Cloudinary), catalogue
│   ├── models/         Mongoose schemas (same collections as backend/src/models)
│   ├── middleware/     admin session, origin check, errors
│   ├── lib/            tokens, email (SMTP), rate limit, telegram
│   ├── config/         env, db, paths
│   └── data/artwork.mjs  the store's built-in product logos (for the inventory list)
└── scripts/seed-admin.mjs
```

## Run (development)

```bash
npm install
copy .env.example .env     # then fill in MONGODB_URI, JWT_SECRET, …
npm run dev                # → http://localhost:5001   (GET /api/health)
```

The portal (`admin/`, `npm run dev` → http://localhost:3001) forwards `/api` here.

## Accounts

No sign-up page. From this folder:

```bash
npm run seed:admin -- owner@example.com                  # prints a generated password (once)
npm run seed:admin -- owner@example.com "new-password"   # sets or resets the password
```

## Endpoints

`GET /api/health` is public. Everything else lives under `/api/admin` and needs the admin
session (cookie, or `Authorization: Bearer <token>`) — or the `x-admin-secret` header
for scripts.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/admin/auth/login` · `/logout` | Sign in / out (10 attempts per 15 min and IP) |
| GET | `/api/admin/auth/me` | The signed-in admin |
| GET | `/api/admin/overview` | Counters |
| GET/POST | `/api/admin/products` | Inventory / add a product (JSON, or multipart with `data` + `image`) |
| PATCH/DELETE | `/api/admin/products/:productId` | Edit / remove a product |
| GET | `/api/admin/orders` | Orders with status filter, search and paging |
| PATCH | `/api/admin/orders/:id` | Change the status (verified / rejected / more info also emails the customer) |
| GET/PATCH | `/api/admin/payment-submissions/:id` | Payment proofs / review one |
| GET | `/api/admin/payment-submissions/:id/proof` | The screenshot (`?format=json` answers its address) |
| GET/PATCH | `/api/admin/resellers/:id` | Resellers / approve or suspend |
| GET/PATCH | `/api/admin/bulk-requests/:id` | Quotations / answer one |
| GET/PATCH | `/api/admin/reviews/:id` | Reviews / moderate |
| GET/PUT | `/api/admin/payment-settings` | The store's receiving details |

## Sign-in when the portal is on another site

Locally the portal and this API share one address and the session lives in an httpOnly
cookie. On Vercel they are two different sites, and browsers refuse that cookie there
(Safari always, others in private windows). So `POST /api/admin/auth/login` answers a
cross-site portal with the session token as well; the portal keeps it and sends it back
as `Authorization: Bearer …`. Nothing to configure for this — `ADMIN_COOKIE_SAMESITE`
stays `strict`.

## Deploy to Vercel (free)

1. **Add New → Project**, import the repo, **Root Directory `admin-backend`**, Framework
   Preset **Other** (no build command). `vercel.json` routes every request to
   `api/index.js`.
2. **Environment Variables** (Production):

   | Key | Value |
   | --- | --- |
   | `MONGODB_URI` | the same Atlas connection string the store backend uses |
   | `JWT_SECRET` | long random string — admin sessions are signed with it |
   | `ADMIN_SECRET` | long random string — for scripts (`x-admin-secret`) |
   | `CORS_ORIGIN` | the portal's address, e.g. `https://admin-weber.vercel.app` |
   | `SITE_URL` | the storefront's public address |
   | `REVALIDATE_SECRET` | same value as in the storefront |
   | `SMTP_HOST` `SMTP_PORT` `SMTP_SECURE` `SMTP_USER` `SMTP_PASS` `MAIL_FROM` `NOTIFY_EMAIL` | outgoing email |
   | `CLOUDINARY_CLOUD_NAME` `CLOUDINARY_API_KEY` `CLOUDINARY_API_SECRET` | product pictures |
   | `TELEGRAM_BOT_TOKEN` `TELEGRAM_CHAT_ID` | optional sign-in alerts |

3. Deploy and open `https://<project>.vercel.app/api/health` — it should answer
   `{"ok":true,"service":"weber-admin-api","db":true}`.
4. In the **portal's** Vercel project set `VITE_API_URL` to this address and redeploy it.

In Atlas → Network Access, `0.0.0.0/0` must be allowed (Vercel has no fixed addresses).
Picture uploads are limited to 4 MB by Vercel's 4.5 MB request limit.
