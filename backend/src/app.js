import cors from 'cors'
import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import { env } from './config/env.js'
import { adminDist } from './config/paths.js'
import { apiRouter } from './routes/index.js'
import { errorHandler, notFound } from './middleware/error.js'
import { attachAdmin, attachReseller } from './middleware/auth.js'

export function createApp() {
  const app = express()
  app.set('trust proxy', 1)
  app.disable('x-powered-by')

  // Only needed for direct (non-proxied) browser calls — the storefront normally
  // reaches this API through Next.js rewrites, which are same-origin.
  app.use(
    cors({
      origin: (origin, cb) =>
        cb(null, !origin || env.corsOrigins.includes('*') || env.corsOrigins.includes(origin)),
      credentials: true,
    }),
  )
  app.use(express.json({ limit: '64kb' }))
  app.use(attachReseller)
  app.use(attachAdmin)

  app.use('/api', apiRouter)

  // The admin portal's production build (admin/dist) is served by the API itself,
  // at /admin, so its session cookie and uploads stay same-origin. In development
  // the portal runs on its own port: `npm run dev` inside admin/.
  if (fs.existsSync(path.join(adminDist, 'index.html'))) {
    app.use(
      '/admin',
      express.static(adminDist),
      (_req, res) => res.sendFile(path.join(adminDist, 'index.html')),
    )
  }

  app.use(notFound)
  app.use(errorHandler)
  return app
}
