# Weber Store — Admin portal (frontend)

The store owner's back office: **Orders** (live list, change the status) and
**Inventory** (add, edit, hide and delete products, pictures on Cloudinary). Nothing
else, on purpose.

This project is **only the UI** — a React + Vite single-page app. Every request goes to
the admin API, which is its own project: `admin-backend/`.

```
admin/
├── src/
│   ├── api.ts          every call to the admin API; reads VITE_API_URL
│   ├── components/     Login, Shell (navigation), Orders, Products, ProductForm, ui
│   └── styles.css
├── index.html
└── .env.example        the one key the portal needs
```

## Run (development)

```bash
npm run dev        # → http://localhost:3001
```

…and in `admin-backend/`: `npm run dev` (→ http://localhost:5001). The dev server
forwards `/api` to it, so `VITE_API_URL` stays empty locally. The store backend does not
need to run for the portal to work — only the database does.

## The API address

`VITE_API_URL` (see `.env.example`) is the only setting. Empty = same address as the
portal. On Vercel it is the admin API's address, without a trailing slash. It is compiled
into the build, so change it → redeploy.

## Deploy to Vercel (free)

1. Import the repo, **Root Directory `admin`** — Vercel detects Vite (build
   `npm run build`, output `dist`). No `vercel.json` is needed.
2. Environment variable for Production: `VITE_API_URL` = the admin API's address, e.g.
   `https://admin-api-weber.vercel.app`.
3. Deploy. On the admin API project, `CORS_ORIGIN` must be this portal's address.

Picture uploads stay under 4 MB because of Vercel's 4.5 MB request limit.
