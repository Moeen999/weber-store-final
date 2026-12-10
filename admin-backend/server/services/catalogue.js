import { env } from '../config/env.js'
import { Product, toStorefrontProduct } from '../models/Product.js'
import { artworkAssets } from '../data/artwork.mjs'

/**
 * The admin server's view of the catalogue: it reads and writes the same
 * `Product` collection the store API sells from. It never needs the catalogue
 * that ships in code — the store API copies that into an empty database.
 */

// The storefront's built-in product logos (a copy of the storefront's product-image
// data in ../data/artwork.mjs), so the inventory list shows what the store shows.
// A plain static import, so serverless bundlers trace and include it.
const { byBrand, byProductId } = artworkAssets
const normalizeBrand = (brand) =>
  String(brand ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
const artworkFor = (product) => byProductId[product.id] ?? byBrand[normalizeBrand(product.brand)] ?? null

/** Everything the admin portal shows about one product, including the picture the store displays. */
export function toAdminProduct(doc) {
  const { _id, __v, deletedAt, imagePublicId, ...rest } = doc
  const product = toStorefrontProduct(doc)
  return {
    ...rest,
    ...product,
    productId: doc.productId,
    // Absolute when uploaded, a storefront path (prefix with `storeUrl`) for built-in artwork.
    image: product.image ?? artworkFor(product),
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
  const docs = await Product.find({ deletedAt: null }).sort({ sortOrder: 1, productId: 1 }).lean()
  return docs.map(toAdminProduct)
}

/** Product id for the next product the admin adds (181 and up — 1–180 are the built-in ones). */
export async function nextProductId() {
  const last = await Product.findOne({}).sort({ productId: -1 }).select('productId').lean()
  return Math.max(180, last?.productId ?? 0) + 1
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
      `[catalogue] Storefront could not be notified (${error.message}) — its pages refresh by themselves within a minute.`,
    )
  }
}

/** After any admin change: tell the storefront. */
export async function catalogueChanged() {
  await notifyStorefront()
}
