import { dbState, isDatabaseOutage } from '../middleware/error.js'
import { Product, toStorefrontProduct } from '../models/Product.js'
import { catalogueProducts, getProductDetails } from '../shared/index.js'

/**
 * The catalogue the whole store side works with: prices for checkout, the AI
 * assistant's product knowledge, the Telegram bot feed and the storefront feed.
 *
 * It lives in MongoDB and is edited through the admin portal. On first start the
 * database is filled with the catalogue that ships in code, and for as long as
 * the database has no products (or cannot be reached) that built-in catalogue
 * is served instead — so the store never loses its products.
 */

const TTL_MS = 20_000

let cache = { at: 0, data: null }
let seeding = null

/* ---------- documents ↔ products ---------- */

/** The built-in catalogue as it is stored in the database the first time round. */
function seedDocuments() {
  return catalogueProducts.map((product, index) => ({
    productId: product.id,
    name: product.name,
    brand: product.brand,
    category: product.category,
    duration: product.duration,
    price: product.price,
    originalPrice: product.originalPrice ?? null,
    rating: product.rating ?? 0,
    reviews: product.reviews ?? null,
    delivery: product.delivery ?? null,
    badge: product.badge ?? null,
    stock: product.stock ?? null,
    description: product.description ?? '',
    mark: product.mark ?? '',
    visual: product.visual,
    details: getProductDetails(product.id) ?? {},
    // The storefront has only ever shown the detail sections of these products.
    detailsPublished: product.id >= 161,
    active: true,
    sortOrder: index,
  }))
}

const isListed = (doc) => doc.active && !doc.deletedAt

function fromDatabase(docs) {
  const products = docs.filter(isListed).map(toStorefrontProduct)
  const details = {}
  for (const doc of docs) {
    if (isListed(doc) && doc.detailsPublished && doc.details) details[doc.productId] = doc.details
  }
  return { source: 'database', products, details }
}

function fromBuiltin() {
  const details = {}
  for (const product of catalogueProducts) {
    if (product.id >= 161) details[product.id] = getProductDetails(product.id)
  }
  return { source: 'defaults', products: [...catalogueProducts], details }
}

/* ---------- reading ---------- */

/** `{ source, products, details }` — every product that is for sale right now. Cached 20 s. */
export async function getCatalogue({ fresh = false } = {}) {
  if (fresh) cache = { at: 0, data: null }
  if (cache.data && Date.now() - cache.at < TTL_MS) return cache.data

  let data
  if (dbState.ready) {
    try {
      const docs = await Product.find({}).sort({ sortOrder: 1, productId: 1 }).lean()
      data = docs.length ? fromDatabase(docs) : fromBuiltin()
    } catch (error) {
      if (!isDatabaseOutage(error)) throw error
      data = fromBuiltin()
    }
  } else {
    data = fromBuiltin()
  }
  cache = { at: Date.now(), data }
  return data
}

export async function getActiveProducts() {
  return (await getCatalogue()).products
}

/** Drops the cache: the next read goes back to the database. */
export function invalidateCatalogue() {
  cache = { at: 0, data: null }
}

/* ---------- first start ---------- */

/** Copies the built-in catalogue into an empty database. Safe to call repeatedly. */
export function ensureCatalogueSeeded() {
  if (!dbState.ready) return Promise.resolve()
  if (seeding) return seeding
  seeding = (async () => {
    try {
      if (await Product.exists({})) return
      const documents = seedDocuments()
      await Product.insertMany(documents, { ordered: true })
      invalidateCatalogue()
      console.log(
        `[catalogue] Stored the ${documents.length} products of the built-in catalogue in the database.`,
      )
    } catch (error) {
      console.warn(`[catalogue] Could not store the built-in catalogue: ${error.message}`)
      throw error
    } finally {
      // Lets a later call try again if this one failed.
      seeding = null
    }
  })()
  return seeding
}
