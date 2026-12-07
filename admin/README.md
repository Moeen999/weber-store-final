# Weber Store — Admin portal

The store owner's back office: **Orders** (live list, change the status) and
**Inventory** (add, edit, hide and delete products, with pictures on Cloudinary).
There is nothing else in it on purpose.

```
admin/     React + Vite single-page app
  dev      http://localhost:3001   (its own port — the storefront is on 3000)
  prod     served by the API at    <API origin>/admin
```

## Run it

```bash
npm install        # once
npm run dev        # → http://localhost:3001
```

The backend API must be running (`npm run dev:backend` from the repo root). In
development the portal hands every `/api` call to it, so the session cookie is
same-origin here exactly as in production.

## Accounts

The portal has no sign-up page. Accounts are created once, from `backend/`:

```bash
npm run seed:admin -- owner@example.com                  # prints a generated password (shown once)
npm run seed:admin -- owner@example.com "new-password"   # sets or resets the password
```

## Production

**Option A — the API serves it (nothing else to configure).** Build it once; the API
serves the result at `/admin`:

```bash
npm run build        # writes dist/ (asset paths start with /admin/)
npm start            # in backend/ → http://localhost:5000/admin
```

**Option B — host it as its own static site** (Vercel, Netlify, …): build command
`npm run build:standalone`, output directory `dist`, and set `VITE_API_URL` to the API's
origin. Then add that origin to `CORS_ORIGIN` in `backend/.env` and, when it is on a
different site than the API, set `ADMIN_COOKIE_SAMESITE=none`.

## Structure

```
src/
├── App.tsx                 # session, navigation, notifications
├── api.ts                  # every call to the API
├── types.ts                # product / order shapes, statuses and their labels
├── styles.css              # the storefront's own look (DM Sans + Manrope, paper, hairlines)
└── components/
    ├── Login.tsx           # sign-in form
    ├── Shell.tsx           # sidebar + navigation
    ├── Products.tsx        # inventory table
    ├── ProductForm.tsx     # add / edit dialog, picture upload
    ├── Orders.tsx          # live orders, status changes, order details
    └── ui.tsx              # fields, dialog, switch, small building blocks
```
