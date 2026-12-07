import { applyCatalogue, builtinCatalogueProducts, type Product } from '@/data/catalogue'
import { applyCatalogueGroups } from '@/data/catalogue-groups'
import { applyProductImages } from '@/data/product-images'
import { applyProductDetails, type ProductDetails } from '@/data/product-details'

/** What `GET /api/catalogue` returns: the catalogue as it is stored in the database. */
export type CataloguePayload = {
  source: 'database' | 'defaults'
  products: Product[]
  details: Record<number, ProductDetails>
}

// The payload the data modules currently hold. Comparing by object identity keeps
// `applyLiveCatalogue` cheap: it is called on every render, but only a new payload
// (a navigation, or the first client render) changes anything.
let applied: CataloguePayload | null | undefined

/**
 * Makes a catalogue coming from the API the live one: every data module is
 * updated in place, so the components that import them render the new products
 * with no further wiring. `null` puts the built-in catalogue back.
 *
 * Runs on the server (before rendering) and again on the client (first render),
 * so both always start from the same products.
 */
export function applyLiveCatalogue(payload: CataloguePayload | null | undefined) {
  if (payload === applied) return
  applied = payload ?? null

  const products = payload?.products?.length ? payload.products : builtinCatalogueProducts
  applyCatalogue(products.map((product) => ({ ...product })))
  applyCatalogueGroups()
  applyProductImages(products)
  applyProductDetails(payload?.products?.length ? payload.details : null)
}
