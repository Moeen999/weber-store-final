import { productDetailsById, detailsAreLive, type ProductDetails } from '@/data/product-details'

/**
 * Product details shown on the storefront ("What you get", activation, notes).
 *
 * They come from the catalogue data — the live one when the admin portal manages
 * it, otherwise `src/data/product-details.ts`. The file is filtered to the
 * products whose sections are published (ids 161 and up); the live catalogue
 * arrives already filtered.
 */
export async function getPublishedProductDetails() {
  return detailsAreLive()
    ? productDetailsById
    : (Object.fromEntries(
        Object.entries(productDetailsById).filter(([productId]) => Number(productId) >= 161),
      ) as Record<number, ProductDetails>)
}
