# Weber Store — Store backend

Node.js + Express + MongoDB Atlas (Mongoose), ES modules. This is the **storefront's**
API: catalogue, checkout, payments, resellers, reviews, the Weber AI Assistant, Telegram
alerts. The admin portal has its own API (`../admin-backend/`) — both read the same
MongoDB database, so they always agree about products.

The Next.js storefront proxies `/api/*` here (`frontend/next.config.ts` + `BACKEND_URL`),
so browser calls stay same-origin without CORS.

```
storefront ──► Next.js (:3000) ──/api/* rewrites──► this API (:5000) ──► MongoDB Atlas
admin portal ─► admin (:3001) ──/api/*──► admin API (admin-backend, :5001) ──┘
```

## 1. Environment keys (`backend/.env`, template in `.env.example`)

| Key | Used for |
| --- | --- |
| `MONGODB_URI` | Atlas connection string (keep a db name in the path) |
| `JWT_SECRET` | Reseller session cookies |
| `SMTP_HOST/PORT/SECURE/USER/PASS`, `MAIL_FROM`, `NOTIFY_EMAIL` | All outgoing email (order/payment/reseller/review alerts). Gmail needs an *app password*. |
| `AI_PROVIDER`, `GEMINI_API_KEY`, `APP_OPENAI_API_KEY`, `AI_MODEL` | Weber AI Assistant — Google Gemini (free tier) or OpenAI |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Optional admin alerts |
| `CLOUDINARY_*` | Payment-proof screenshots (nothing is saved on this server) |
| `SITE_URL`, `CORS_ORIGIN`, `PORT` | Storefront URL, allowed origins, port |

Checks: `npm run check:email` (sends one real test mail), `npm run check:cloudinary`,
`npm run check:ai` (asks the assistant's model one question, prints which models the key can use).

## 2. Run

```bash
npm run dev        # http://localhost:5000
```

`/api/health` reports `"db": true|false`. Without `MONGODB_URI` the API still boots
(serving the built-in catalogue, the AI assistant and the bot feed); database routes
answer `503`.

## 3. Products live in the database

On first start with an empty database the API copies in the catalogue that ships in code
(`frontend/src/data/catalogue.ts`, products 101–180). While the database is unreachable
that built-in catalogue is served instead. Everything reads one cached view (20 s):
checkout prices, the AI assistant, the Telegram bot feed and `GET /api/catalogue`, which
the storefront renders from.

Product changes are made in the admin portal (`admin/` + `admin-backend/`), which writes the
same collection and asks the storefront to refresh its pages itself (`REVALIDATE_SECRET`
in `admin-backend/.env`, matching `frontend/.env`). This project has **no admin endpoints**.

## 4. Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/catalogue` | Every product that is for sale, with its details |
| POST | `/api/checkout/orders` | Create an order — prices are computed server-side |
| POST | `/api/orders/track` | Track an order (reference + email) |
| GET | `/api/payment/options?order=&token=` | Order summary + enabled payment methods |
| POST | `/api/payment/submit` | Transaction reference + proof screenshot (multipart) |
| POST | `/api/reseller/register` · `/login` · `/logout` | Reseller auth (`app-session` cookie) |
| GET/PATCH | `/api/reseller/me` | Profile |
| GET/POST | `/api/reseller/orders` | Reseller dashboard orders |
| POST | `/api/reseller/forgot-password` · `/reset-password` | Password reset by email link |
| POST | `/api/reseller/bulk-request` | Custom quotation request (21+ units) |
| GET/POST | `/api/reviews` | Approved reviews + summary / submit (pending moderation) |
| POST | `/api/ai-support` | Weber AI Assistant |
| GET | `/api/bot/catalogue` | Live catalogue feed for the Telegram bot |
| GET | `/api/health` | Health check |

Payment receiving details (bank / JazzCash / Easypaisa / Binance) are seeded; edit
`scripts/seed-payment-settings.mjs` and run `npm run seed:payment-settings` to change them.

## 5. The admin API is a separate project

Sign-in, inventory and the other admin endpoints live in `../admin-backend/`, which uses
the same database. Nothing is copied between the two projects, so when a schema in
`src/models/` changes, change it in `admin-backend/server/models/` as well.

## 6. Structure

```
backend/
├── src/
│   ├── server.js            # boot on a normal server: DB connect, catalogue seed, listen
│   ├── app.js               # Express app (cors, json, sessions, routes)
│   ├── routes/index.js      # storefront routes → controllers
│   ├── controllers/         # order, reseller, payment, review, aiSupport, bot, catalogue
│   ├── services/            # catalogue (products from the database), pricing, alerts, knowledge, storage
│   ├── models/              # Mongoose schemas
│   ├── middleware/          # reseller sessions, errors
│   ├── lib/                 # auth, email (SMTP), telegram, rate limit
│   ├── config/              # env, db, paths
│   └── shared/index.js      # the storefront's shared modules (the copies in storefront/)
├── storefront/              # copies of the storefront's catalogue, prices and validation
├── api/index.js             # Vercel entry (vercel.json sends every request here)
└── scripts/                 # sync-storefront, seed-payment-settings, check-email, check-cloudinary, check-ai
```

### One source of truth for prices and rules

The API uses the storefront's own modules for the built-in catalogue, the discount
rules and validation. Copies of them, converted to plain JavaScript, live in
`storefront/`, so `backend/` runs on its own (Vercel deploys only this folder) and
nothing has to be compiled at deploy time. `npm run sync:storefront` refreshes the
copies from `frontend/src`, and also runs by itself before `npm run dev` /
`npm start`. After changing one of those storefront files, commit the updated files in
`storefront/`.

## 7. Deploy to Vercel (for testing)

1. **Add New → Project**, import the repo, **Root Directory `backend`**. `vercel.json`
   sets the rest: no framework, and every request goes to `api/index.js`.
2. **Environment Variables** (Production) — the same values as the local `.env`:
   `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN` and `SITE_URL` (the storefront's address),
   the SMTP keys, the Cloudinary keys, `AI_PROVIDER=gemini` and `GEMINI_API_KEY`.
3. Deploy, then open `https://<project>.vercel.app/api/health` — it should answer
   `{"ok":true,"service":"weber-store-api","db":true}`.
4. On the **storefront's** project set `BACKEND_URL` to this address (no trailing slash)
   and `REVALIDATE_SECRET`, then redeploy the storefront.

On a normal server instead (any host with Node 24): `npm install`, `npm start`, same keys.
