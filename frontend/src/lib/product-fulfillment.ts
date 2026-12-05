import { productDetailsById, type ProductDetails } from '@/data/product-details'

/**
 * Product details shown on the storefront. Served straight from the catalogue
 * data so the storefront runs and deploys without a CMS connection — edit
 * `src/data/product-details.ts` to change features / activation notes.
 */
const storefrontProductDetails = Object.fromEntries(
  Object.entries(productDetailsById).filter(([productId]) => {
    const id = Number(productId)
    return id >= 161 && id <= 180
  }),
) as Record<number, ProductDetails>

export async function getPublishedProductDetails() {
  return storefrontProductDetails
}
