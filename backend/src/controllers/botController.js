import { asyncHandler } from '../middleware/error.js'
import { getCatalogue } from '../services/catalogue.js'

const slugify = (value) =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

/**
 * GET /api/bot/catalogue — live catalogue feed for the Webershop Telegram bot,
 * in the shape its menus expect: { categories: [{ id, title, products: [...] }] }.
 * Lets the bot replace its static product list with the website's single source of truth.
 */
export const botCatalogue = asyncHandler(async (_req, res) => {
  const groups = new Map()
  for (const product of (await getCatalogue()).products) {
    if (!groups.has(product.category)) {
      groups.set(product.category, {
        id: slugify(product.category),
        title: product.category,
        products: [],
      })
    }
    groups.get(product.category).products.push({
      id: product.id,
      name: product.name,
      duration: product.duration ?? product.tag,
      price: product.price,
      deal: Boolean(product.badge),
    })
  }
  res.set('Cache-Control', 'public, max-age=300')
  return res.json({ ok: true, currency: 'USD', categories: [...groups.values()] })
})
