import { createAdminApp } from '../server/app.js'
import { startDB } from '../server/config/db.js'

/**
 * Vercel entry point. With Root Directory `admin-backend`, vercel.json sends every
 * request of this project's domain to this one function. The database connection is
 * opened once per warm instance — startDB never rejects and keeps retrying on its own
 * when Atlas is unreachable. It is awaited first, so a cold start waits for the
 * connection instead of answering 503.
 */
const app = createAdminApp()
const connected = startDB()

export default async function handler(req, res) {
  try {
    await connected
    return app(req, res)
  } catch (error) {
    console.error('[api] unhandled error:', error)
    if (!res.headersSent) {
      res.status(500).json({ error: 'Something went wrong' })
    }
  }
}
