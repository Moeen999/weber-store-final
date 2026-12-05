# Weber Store — Backend API

Node.js + Express + MongoDB Atlas (Mongoose), written in ES modules (`"type": "module"`).
It powers every `/api/*` call the storefront makes: checkout, order tracking, payments,
the reseller program, customer reviews, the Weber AI Assistant and Telegram alerts.

The Next.js app (in `frontend/`) **proxies** `/api/...` requests to this service through
`rewrites` in `frontend/next.config.ts`, so browser calls stay same-origin and the reseller
session cookie keeps working without any CORS configuration.

```
browser ──► Next.js (:3000)  ──/api/* rewrites──►  this API (:5000)  ──► MongoDB Atlas
```

## 1. Environment keys — and where each one goes

| Key | File | Used for |
| --- | --- | --- |
| `PAYLOAD_SECRET` | `frontend/.env` | Payload CMS (part of the Figma template the storefront was built on) |
| `BACKEND_URL` | `frontend/.env` | Proxy target for `/api/*` (default `http://localhost:5000`) |
| `MONGODB_URI` | `backend/.env` | Atlas connection string (keep a db name in the path) |
| `JWT_SECRET`, `ADMIN_SECRET` | `backend/.env` | Reseller sessions / `/api/admin/*` protection |
| `RESEND_APIKEY`, `RESEND_FROM_EMAIL`, `RESEND_REPLY_TO`, `NOTIFY_EMAIL` | `backend/.env` | All outgoing email (Resend) |
| `APP_OPENAI_API_KEY` | `backend/.env` | Weber AI Assistant |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | `backend/.env` | Optional Telegram alerts to the admin chat |
| `CLOUDINARY_URL` (or `CLOUDINARY_CLOUD_NAME` + `_API_KEY` + `_API_SECRET`) | `backend/.env` | Optional — upload payment proofs to Cloudinary instead of `backend/uploads/` |
| `SITE_URL`, `CORS_ORIGIN`, `PORT` | `backend/.env` | Storefront URL (reset links, AI page knowledge), origins, port |

`RESEND_*` are also read by the Payload admin "Email notifications" page, so they exist
in `frontend/.env` too. Never commit either `.env` file (both are git-ignored).

> **Resend only delivers from a domain you verified** at https://resend.com/domains — it
> cannot send *from* a `gmail.com` address. Add your domain there and set e.g.
> `RESEND_FROM_EMAIL=Weber Store <noreply@yourdomain.com>`; replies go to
> `RESEND_REPLY_TO`. For quick tests only, `RESEND_FROM_EMAIL=onboarding@resend.dev`
> works when the recipient is your own Resend login address.

## 2. Run it

From the repo root, one command starts the API **and** the storefront:

```bash
npm run dev
```

Or run the API on its own:

```bash
cd backend
npm install
# paste MONGODB_URI (and real secrets) into .env
npm run dev          # http://localhost:5000  → check /api/health
```

`/api/health` reports `"db": true|false`. Without `MONGODB_URI` the API still boots and
serves the AI assistant and the bot catalogue; database routes answer `503`.

## 3. Storefront endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/checkout/orders` | Create an order — **prices are computed server-side** from the catalogue |
| POST | `/api/orders/track` | Track an order (reference + email) |
| GET | `/api/payment/options?order=&token=` | Order summary + enabled payment methods |
| POST | `/api/payment/submit` | Submit transaction reference + proof screenshot (multipart) |
| POST | `/api/reseller/register` · `/login` · `/logout` | Reseller auth (httpOnly `app-session` cookie) |
| GET/PATCH | `/api/reseller/me` | Profile |
| GET/POST | `/api/reseller/orders` | Reseller dashboard orders |
| POST | `/api/reseller/forgot-password` · `/reset-password` | Password reset by email link |
| POST | `/api/reseller/bulk-request` | Custom quotation request (21+ units) |
| GET/POST | `/api/reviews` | Approved reviews + summary / submit a review (pending moderation) |
| POST | `/api/ai-support` | Weber AI Assistant (OpenAI Responses API, strict JSON output) |
| GET | `/api/bot/catalogue` | Live catalogue feed for the Telegram bot |
| GET | `/api/health` | Health check |

## 4. Admin endpoints — how the store owner manages the store

These replace the admin panel that only worked inside Figma. Every day-to-day action is a
single request with the header `x-admin-secret: <ADMIN_SECRET>`:

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/admin/overview` | Counters (orders, pending payments, resellers, …) |
| GET | `/api/admin/orders?status=` · PATCH `/api/admin/orders/:id` | List / change order status |
| GET | `/api/admin/payment-submissions?status=` | Payment proofs waiting for review |
| PATCH | `/api/admin/payment-submissions/:id` | `verified` / `rejected` / `additional_information_required` — updates the order and emails the customer |
| GET | `/api/admin/payment-submissions/:id/proof` | The uploaded screenshot (also accepts `?secret=`) |
| GET · PATCH | `/api/admin/resellers` · `/api/admin/resellers/:id` | List / approve or suspend |
| GET · PATCH | `/api/admin/bulk-requests` · `/api/admin/bulk-requests/:id` | Approve quotations (`approvedDiscount`, `finalTotal`) |
| GET · PATCH | `/api/admin/reviews` · `/api/admin/reviews/:id` | Moderate reviews (new ones are `pending` until approved) |
| GET · PUT | `/api/admin/payment-settings` | Receiving details for bank / JazzCash / Easypaisa / Binance |

**Payment methods come from the store's receiving details.** The current bank / JazzCash /
Binance details are in `scripts/seed-payment-settings.mjs` — edit it when they change and run:

```bash
npm run seed:payment-settings     # in backend/, once per environment
```

Individual methods can also be updated at any time, e.g.:

```bash
curl -X PUT http://localhost:5000/api/admin/payment-settings ^
  -H "x-admin-secret: YOUR_ADMIN_SECRET" -H "content-type: application/json" ^
  -d "{\"bank\":{\"enabled\":true,\"bankName\":\"HBL\",\"accountHolderName\":\"Weber Store\",\"iban\":\"PK36...\",\"instructions\":\"Send exactly the order total, then upload the screenshot.\"}}"
```

## 5. Bot integration

- **Weber AI Assistant** (the chat widget in the storefront) is served by
  `src/controllers/aiSupportController.js`. Its knowledge comes from the live
  catalogue, the storefront pages (`SITE_URL`, cached 5 min) and the verified store
  rules in `src/services/knowledge.js`. The OpenAI key never reaches the browser.
- **Telegram** — set `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` and the API messages the
  admin chat on every new order, payment proof, reseller registration/login and review
  (`src/lib/telegram.js`). `GET /api/bot/catalogue` lets the Webershop Telegram bot
  replace its static product list with the website's catalogue.

## 6. Structure

```
backend/
├── src/
│   ├── server.js            # boot: DB connect, HTTP server, graceful shutdown
│   ├── app.js               # Express app (cors, json, session middleware, routes)
│   ├── routes/index.js      # every route → controller
│   ├── controllers/         # order, reseller, payment, review, aiSupport, bot, admin
│   ├── services/            # pricing (order totals), alerts (email + Telegram), knowledge (AI)
│   ├── models/              # Mongoose schemas (Reseller, Order, PaymentSubmission, Review, …)
│   ├── middleware/          # reseller session, admin guard, errors
│   ├── lib/                 # auth (scrypt + JWT cookies), email (Resend), telegram, rate limit
│   ├── config/              # env, db, paths, register.mjs + ts-hooks.mjs
│   └── shared/index.js      # re-exports the storefront's shared TS modules
├── scripts/                 # import-graph.mjs (dependency report), seed-payment-settings.mjs
└── uploads/                 # payment proof screenshots when Cloudinary is not configured (git-ignored)
```

### One source of truth for prices and rules

The backend imports these storefront modules **directly** (Node 24 strips the TypeScript;
`src/config/ts-hooks.mjs` resolves the `@/` alias):

- `frontend/src/data/catalogue.ts` — products and prices
- `frontend/src/lib/reseller-pricing.ts` — discount rules (10% at 5–20 units, quotations at 21+)
- `frontend/src/lib/reseller-validation.ts`, `frontend/src/lib/review-validation.ts` — form validation

Change a price in the catalogue and both the storefront and the API follow.
