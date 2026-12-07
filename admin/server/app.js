import cors from 'cors'
import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import { env } from './config/env.js'
import { adminDist } from './config/paths.js'
import { apiRouter } from './routes/index.js'
import { errorHandler, notFound } from './middleware/error.js'
import { attachAdmin } from './middleware/auth.js'

export function createAdminApp() {
  const app = express()
  app.set('trust proxy', 1)
  app.disable('x-powered-by')

  // The portal talks to this API same-origin everywhere (Vite proxy in development,
  // one Vercel project in production). CORS only matters when both are hosted on
  // different sites.
  app.use(
    cors({
      origin: (origin, cb) =>
        cb(null, !origin || env.corsOrigins.includes('*') || env.corsOrigins.includes(origin)),
      credentials: true,
    }),
  )
  app.use(express.json({ limit: '64kb' }))
  app.use(attachAdmin)

  app.use('/api', apiRouter)

  // Local production mode (`npm run start`): serve the built portal as well.
  // On Vercel the platform serves dist/ itself and this block is skipped.
  if (fs.existsSync(path.join(adminDist, 'index.html'))) {
    app.use(express.static(adminDist))
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) return next()
      res.sendFile(path.join(adminDist, 'index.html'))
    })
  }

  app.use(notFound)
  app.use(errorHandler)
  return app
}
