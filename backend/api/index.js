import { createApp } from '../src/app.js'
import { startDB } from '../src/config/db.js'
import { ensureCatalogueSeeded } from '../src/services/catalogue.js'

/**
 * Vercel entry point. With Root Directory `backend`, vercel.json sends every request
 * of this project's address to this one function. The database connection is opened
 * once per warm instance — startDB never rejects and keeps retrying on its own when
 * Atlas is unreachable — and an empty database gets the built-in catalogue. It is
 * awaited first, so a cold start waits for the connection instead of answering 503.
 */
const app = createApp()
const ready = startDB().then(() => ensureCatalogueSeeded().catch(() => {}))

export default async function handler(req, res) {
  try {
    await ready
    return app(req, res)
  } catch (error) {
    console.error('[api] unhandled error:', error)
    if (!res.headersSent) {
      res.status(500).json({ error: 'Something went wrong' })
    }
  }
}
