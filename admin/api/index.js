import { createAdminApp } from '../server/app.js'
import { startDB } from '../server/config/db.js'

/**
 * Vercel entry point. With Root Directory `admin`, this file becomes the /api
 * function; `vercel.json` routes every /api/… request to it. The database
 * connection is opened once per warm instance — startDB never rejects and keeps
 * retrying on its own when Atlas is unreachable.
 */
const ready = startDB()
const app = createAdminApp()

export default async function handler(req, res) {
  await ready
  return app(req, res)
}
