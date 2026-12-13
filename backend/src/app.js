import cors from 'cors'
import express from 'express'
import { env } from './config/env.js'
import { apiRouter } from './routes/index.js'
import { errorHandler, notFound } from './middleware/error.js'
import { attachReseller } from './middleware/auth.js'

export function createApp() {
  const app = express()
  app.set('trust proxy', 1)
  // Plain `key=value` query strings (Express 4 would otherwise parse nested objects).
  app.set('query parser', 'simple')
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

  app.use('/api', apiRouter)

  app.use(notFound)
  app.use(errorHandler)
  return app
}
