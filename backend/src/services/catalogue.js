import { env } from '../config/env.js'
import { dbState, isDatabaseOutage } from '../middleware/error.js'
import { Product } from '../models/Product.js'
import {
  builtinCatalogueProducts,
  catalogueProducts,
  catalogueApplicationGroups,
  getProductDetails,
  getProductImage,
} from '../shared/index.js'

/**
 * The catalogue the whole backend works with: prices for checkout, the AI
 * assistant's product knowledge, the Telegram bot feed and the storefront feed.
 *
 * It lives in MongoDB and is edited through the admin portal. On first start the
 * database is filled with the catalogue that ships in code, and for as long as
 * the database has no products (or cannot be reached) that built-in catalogue
 * is served instead — so the store never loses its products.
 */

const TTL_MS = 20_000
const FIRST_ADMIN_PRODUCT_ID = 181

let cache = { at: 0, data: null }
let seeding = null

/* ---------- documents ↔ products ---------- */

/** A product document in the shape the storefront and the pricing code expect. */
function toProduct(doc) {
  const product = {
    id: doc.productId,
    name: doc.name,
    brand: doc.brand,
    category: doc.category,
    duration: doc.duration,
    price: doc.price,
    tag: doc.duration,
    description: doc.description ?? '',
    mark: doc.mark ?? '',
    visual: doc.visual ?? 'pearl',
    rating: doc.rating ?? 0,
  }
  for (const key of ['originalPrice', 'reviews', 'delivery', 'badge', 'stock', 'image']) {
    if (doc[key] !== null && doc[key] !== undefined && doc[key] !== '') product[key] = doc[key]
  }
  return product
}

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
  const products = docs.filter(isListed).map(toProduct)
  const details = {}
  for (const doc of docs) {
    if (isListed(doc) && doc.detailsPublished && doc.details) details[doc.productId] = doc.details
  }
  return { source: 'database', products, details }
}

function fromBuiltin() {
  const details = {}
  for (const product of builtinCatalogueProducts) {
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

/** Product id for the next product the admin adds (181 and up — 1–180 are the built-in ones). */
export async function nextProductId() {
  const last = await Product.findOne({}).sort({ productId: -1 }).select('productId').lean()
  return Math.max(FIRST_ADMIN_PRODUCT_ID - 1, last?.productId ?? 0) + 1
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

/* ---------- telling the storefront ---------- */

/** Asks the storefront to drop its cached pages. Best effort — never throws. */
export async function notifyStorefront() {
  if (!env.revalidateSecret || !env.siteUrl) return
  try {
    const response = await fetch(`${env.siteUrl}/api/revalidate`, {
      method: 'POST',
      headers: { 'x-revalidate-secret': env.revalidateSecret },
      signal: AbortSignal.timeout(5_000),
    })
    if (!response.ok) {
      console.warn(`[catalogue] Storefront did not confirm the refresh (HTTP ${response.status}).`)
    }
  } catch (error) {
    console.warn(
      `[catalogue] Storefront could not be notified (${error.message}) — its pages refresh by themselves within 5 minutes.`,
    )
  }
}

/** After any admin change: drop the cache and tell the storefront. */
export async function catalogueChanged() {
  invalidateCatalogue()
  await notifyStorefront()
}

/* ---------- admin portal listings ---------- */

/** Everything the admin portal shows about one product, including the picture the store displays. */
export function toAdminProduct(doc) {
  const { _id, __v, deletedAt, imagePublicId, ...rest } = doc
  const product = toProduct(doc)
  const storeImage = product.image ? { src: product.image } : getProductImage(product)
  return {
    ...rest,
    ...product,
    productId: doc.productId,
    // Absolute when uploaded, a storefront path (prefix with `storeUrl`) for built-in artwork.
    image: product.image ?? storeImage?.src ?? null,
    imageIsUploaded: Boolean(product.image),
    details: {
      premiumFeatures: doc.details?.premiumFeatures ?? [],
      activationMethod: doc.details?.activationMethod ?? [],
      activationRequirements: doc.details?.activationRequirements ?? [],
      importantNotes: doc.details?.importantNotes ?? [],
    },
  }
}

export async function listAdminProducts() {
  await ensureCatalogueSeeded()
  const docs = await Product.find({ deletedAt: null }).sort({ sortOrder: 1, productId: 1 }).lean()
  return docs.map(toAdminProduct)
}
