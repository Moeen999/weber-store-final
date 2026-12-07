import { getCatalogue } from '../services/catalogue.js'
import { asyncHandler } from '../middleware/error.js'

/**
 * GET /api/catalogue — every product that is for sale right now, with the
 * details the storefront shows. Served straight from the database; while the
 * database is unreachable it answers with the built-in catalogue.
 */
export const publicCatalogue = asyncHandler(async (_req, res) => {
  const { source, products, details } = await getCatalogue()
  res.set('Cache-Control', 'no-store')
  res.json({ ok: true, source, products, details })
})
