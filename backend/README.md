# Weber Store — Backend API

Node.js + Express + MongoDB Atlas (Mongoose), written in ES modules (`"type": "module"`).
It powers every `/api/*` call the storefront makes: the product catalogue, checkout, order
tracking, payments, the reseller program, customer reviews, the Weber AI Assistant and
Telegram alerts — and it is the API behind the admin portal (`admin/`).

The Next.js app (in `frontend/`) **proxies** `/api/...` requests to this service through
`rewrites` in `frontend/next.config.ts`, so browser calls stay same-origin and the reseller
session cookie keeps working without any CORS configuration.

```
browser ──► Next.js (:3000)  ──/api/* rewrites──►  this API (:5000)  ──► MongoDB Atlas
admin   ──► admin portal (:3001 in dev, /admin in production) ──────┘
```

## 1. Environment keys — and where each one goes

| Key | File | Used for |
| --- | --- | --- |
| `BACKEND_URL`, `REVALIDATE_SECRET` | `frontend/.env` | Proxy target for `/api/*`; shared secret that lets the API refresh the storefront after a product changes |
| `MONGODB_URI` | `backend/.env` | Atlas connection string (keep a db name in the path) |
| `JWT_SECRET`, `ADMIN_SECRET` | `backend/.env` | Sessions (resellers and the admin portal) / `x-admin-secret` header for scripts |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `NOTIFY_EMAIL` | `backend/.env` | All outgoing email, sent over SMTP |
| `APP_OPENAI_API_KEY` | `backend/.env` | Weber AI Assistant |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | `backend/.env` | Optional Telegram alerts to the admin chat |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | `backend/.env` | Payment proof screenshots and product pictures are stored on Cloudinary — nothing is saved on this server |
| `SITE_URL`, `CORS_ORIGIN`, `PORT` | `backend/.env` | Storefront URL, allowed origins, port |
| `ADMIN_COOKIE_SAMESITE` | `backend/.env` | Admin session cookie: `strict`, or `none` when the portal is hosted on a different site |

`backend/.env.example` lists every key with a comment. The storefront's own `.env` needs
`BACKEND_URL` and `REVALIDATE_SECRET`. Never commit an `.env` file (all are git-ignored).

**Email** goes out over SMTP. For Gmail that needs an *app password*
(myaccount.google.com/apppasswords — 16 letters, no spaces), not the normal password.
Check the settings with one real test email:

```bash
npm run check:email              # in backend/
```

**Cloudinary** keys are checked the same way with `npm run check:cloudinary`.

## 2. Run it

From the repo root — each folder is its own project:

```bash
npm run dev:backend     # terminal 1 → http://localhost:5000
npm run dev:frontend    # terminal 2 → http://localhost:3000
npm run dev:admin       # terminal 3 → http://localhost:3001
```

Or run the API on its own:

```bash
cd backend
npm install
# paste MONGODB_URI (and real secrets) into .env
npm run dev          # http://localhost:5000  → check /api/health
```

`/api/health` reports `"db": true|false`. Without `MONGODB_URI` the API still boots and
serves the built-in catalogue, the AI assistant and the bot catalogue; database routes
answer `503`.

## 3. Products live in the database

The catalogue the store sells is stored in MongoDB (`Product` collection) and edited
through the admin portal. The first time the API starts with an empty database it copies in
the catalogue that ships in code (`frontend/src/data/catalogue.ts`, products 101–180).
While the database has no products or cannot be reached, that built-in catalogue is served
instead — the store never loses its products.

Everything reads the same catalogue: checkout prices, the AI assistant, the Telegram bot
feed and the storefront itself (`GET /api/catalogue`). After every change made in the
portal the API asks the storefront to drop its cached pages (`POST <SITE_URL>/api/revalidate`
with `REVALIDATE_SECRET`), so a new price or product is live within seconds.

## 4. Storefront endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/catalogue` | Every product that is for sale, with its details |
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

## 5. Admin portal — how the store owner manages the store

The portal (`admin/`) is the everyday interface: **inventory** (add, edit, hide, delete
products) and **orders** (live list, change the status). It signs in to `/api/admin/*`
with an admin account; scripts and curl can also send the header `x-admin-secret`.

```bash
npm run seed:admin -- owner@example.com                  # creates the account and prints a generated password (once)
npm run seed:admin -- owner@example.com "new-password"   # sets or resets the password
```

There is no sign-up page: this script is the only way an admin comes to exist.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/admin/auth/login` · `/logout` | Sign in / out (`admin-session` cookie) |
| GET | `/api/admin/auth/me` | The signed-in admin |
| GET | `/api/admin/products` | Every product with details and picture |
| POST | `/api/admin/products` | Add a product (JSON, or multipart with an `image`) |
| PATCH | `/api/admin/products/:productId` | Change any fields, upload or remove the picture, show/hide |
| DELETE | `/api/admin/products/:productId` | Remove it from the store |
| GET | `/api/admin/orders?status=&q=&page=&perPage=` | One page of orders + counters per status |
| PATCH | `/api/admin/orders/:id` | Change the status (`{ status, note? }`) |
| GET | `/api/admin/overview` | Counters (orders, pending payments, resellers, …) |
| GET | `/api/admin/payment-submissions?status=` | Payment proofs waiting for review |
| PATCH | `/api/admin/payment-submissions/:id` | `verified` / `rejected` / `additional_information_required` |
| GET | `/api/admin/payment-submissions/:id/proof` | The uploaded screenshot |
| GET · PATCH | `/api/admin/resellers` · `/api/admin/resellers/:id` | List / approve or suspend |
| GET · PATCH | `/api/admin/bulk-requests` · `/api/admin/bulk-requests/:id` | Approve quotations (`approvedDiscount`, `finalTotal`) |
| GET · PATCH | `/api/admin/reviews` · `/api/admin/reviews/:id` | Moderate reviews (new ones are `pending` until approved) |
| GET · PUT | `/api/admin/payment-settings` | Receiving details for bank / JazzCash / Easypaisa / Binance |

**Order statuses:** `awaiting_payment`, `pending_payment_verification`, `payment_verified`,
`additional_information_required`, `payment_rejected`, `completed`, `cancelled`. Setting an
order to *verified / rejected / more information* also closes its pending proof and emails
the customer — the same as reviewing the proof itself. Every change is written to the
audit trail (`PaymentAuditEvent`).

**Payment methods come from the store's receiving details.** They are already seeded; to
change them, edit `scripts/seed-payment-settings.mjs` and run `npm run seed:payment-settings`
once, or update a method directly:

```bash
curl -X PUT http://localhost:5000/api/admin/payment-settings ^
  -H "x-admin-secret: YOUR_ADMIN_SECRET" -H "content-type: application/json" ^
  -d "{\"bank\":{\"enabled\":true,\"bankName\":\"HBL\",\"accountHolderName\":\"Weber Store\",\"iban\":\"PK36...\",\"instructions\":\"Send exactly the order total, then upload the screenshot.\"}}"
```

## 6. Bot integration

- **Weber AI Assistant** (the chat widget in the storefront) is served by
  `src/controllers/aiSupportController.js`. Its knowledge comes from the live
  catalogue, the storefront pages (`SITE_URL`, cached 5 min) and the verified store
  rules in `src/services/knowledge.js`. The OpenAI key never reaches the browser.
- **Telegram** — set `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` and the API messages the
  admin chat on every new order, payment proof, reseller registration/login, review and
  admin sign-in (`src/lib/telegram.js`). `GET /api/bot/catalogue` lets the Webershop
  Telegram bot replace its static product list with the website's catalogue.

## 7. Structure

```
backend/
├── src/
│   ├── server.js            # boot: DB connect, seed the catalogue, HTTP server, SMTP check
│   ├── app.js               # Express app (cors, json, sessions, routes, serves admin/dist at /admin)
│   ├── routes/index.js      # every route → controller
│   ├── controllers/         # order, reseller, payment, review, aiSupport, bot, catalogue, admin*
│   ├── services/            # catalogue (products from the database), pricing, alerts, knowledge, storage
│   ├── models/              # Mongoose schemas (Product, Admin, Order, PaymentSubmission, Reseller, …)
│   ├── middleware/          # reseller + admin sessions, admin guard, errors
│   ├── lib/                 # auth (scrypt + signed cookies), email (SMTP), telegram, rate limit
│   ├── config/              # env, db, paths, register.mjs + ts-hooks.mjs
│   └── shared/index.js      # re-exports the storefront's shared TS modules (the built-in catalogue)
├── scripts/                 # seed-admin.mjs, check-email.mjs, check-cloudinary.mjs, seed-payment-settings.mjs
└── uploads/                 # only while Cloudinary is not configured (git-ignored)
```

### One source of truth for prices and rules

The backend imports these storefront modules **directly** (Node 24 strips the TypeScript;
`src/config/ts-hooks.mjs` resolves the `@/` alias):

- `frontend/src/data/catalogue.ts` — the built-in catalogue (copied into the database on first start)
- `frontend/src/lib/reseller-pricing.ts` — discount rules (10% at 5–20 units, quotations at 21+)
- `frontend/src/lib/reseller-validation.ts`, `frontend/src/lib/review-validation.ts` — form validation
