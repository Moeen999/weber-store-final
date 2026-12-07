# Weber Store — Store backend

Node.js + Express + MongoDB Atlas (Mongoose), ES modules. This is the **storefront's**
API: catalogue, checkout, payments, resellers, reviews, the Weber AI Assistant, Telegram
alerts. The admin portal is a separate project (`../admin/`) with its own small server —
both read the same MongoDB database, so they always agree about products.

The Next.js storefront proxies `/api/*` here (`frontend/next.config.ts` + `BACKEND_URL`),
so browser calls stay same-origin without CORS.

```
storefront ──► Next.js (:3000) ──/api/* rewrites──► this API (:5000) ──► MongoDB Atlas
admin portal ─► its own server (admin/server, :5001 local, Vercel in production) ──┘
```

## 1. Environment keys (`backend/.env`, template in `.env.example`)

| Key | Used for |
| --- | --- |
| `MONGODB_URI` | Atlas connection string (keep a db name in the path) |
| `JWT_SECRET` | Reseller session cookies |
| `SMTP_HOST/PORT/SECURE/USER/PASS`, `MAIL_FROM`, `NOTIFY_EMAIL` | All outgoing email (order/payment/reseller/review alerts). Gmail needs an *app password*. |
| `APP_OPENAI_API_KEY` | Weber AI Assistant |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Optional admin alerts |
| `CLOUDINARY_*` | Payment-proof screenshots (nothing is saved on this server) |
| `SITE_URL`, `CORS_ORIGIN`, `PORT` | Storefront URL, allowed origins, port |

Checks: `npm run check:email` (sends one real test mail), `npm run check:cloudinary`.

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

Product changes are made in the admin portal, which writes the same collection and asks
the storefront to refresh its pages itself (`REVALIDATE_SECRET` in `admin/.env`, matching
`frontend/.env`). This project has **no admin endpoints** — they live in `admin/server/`.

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

## 5. Keeping `admin/server` in step

The admin server reuses these files verbatim. After changing any of them in `backend/src`,
run:

```bash
npm run sync:admin-server           # copies them into ../admin/server (+ data/artwork.json)
npm run sync:admin-server -- --check  # report differences without writing
```

Shared: `config/env.js`, `config/paths.js`, `config/db.js`, `middleware/error.js`,
`middleware/auth.js`, `lib/*`, the models, `services/alerts.js`, `services/storage.js`.

## 6. Structure

```
backend/
├── src/
│   ├── server.js            # boot: DB connect, catalogue seed, SMTP check
│   ├── app.js               # Express app (cors, json, sessions, routes)
│   ├── routes/index.js      # storefront routes → controllers
│   ├── controllers/         # order, reseller, payment, review, aiSupport, bot, catalogue
│   ├── services/            # catalogue (products from the database), pricing, alerts, knowledge, storage
│   ├── models/              # Mongoose schemas — the single source, mirrored into admin/server
│   ├── middleware/          # reseller + admin sessions, errors
│   ├── lib/                 # auth, email (SMTP), telegram, rate limit
│   ├── config/              # env, db, paths, register.mjs + ts-hooks.mjs
│   └── shared/index.js      # re-exports the storefront's shared TS modules
└── scripts/                 # seed-payment-settings, check-email, check-cloudinary, sync-admin-server
```

### One source of truth for prices and rules

The backend imports these storefront modules directly (Node 24 strips the TypeScript):
`catalogue.ts` (the built-in catalogue), `reseller-pricing.ts` (discount rules),
`reseller-validation.ts`, `review-validation.ts`.
