import cors from 'cors'
import express from 'express'
import { env } from './config/env.js'
import { apiRouter } from './routes/index.js'
import { errorHandler, notFound } from './middleware/error.js'
import { attachAdmin, originAllowed } from './middleware/auth.js'

export function createAdminApp() {
  const app = express()
  app.set('trust proxy', 1)
  app.disable('x-powered-by')

  // The admin portal is its own site and calls this API from the browser, so every
  // answer has to name the portal's origin (CORS_ORIGIN) for the browser to accept it.
  app.use(
    cors({
      origin: (origin, cb) => cb(null, !origin || originAllowed(origin)),
      credentials: true,
    }),
  )
  app.use(express.json({ limit: '64kb' }))
  app.use(attachAdmin)

  app.use('/api', apiRouter)

  app.use(notFound)
  app.use(errorHandler)
  return app
}
