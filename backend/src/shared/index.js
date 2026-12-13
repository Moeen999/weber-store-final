/**
 * Shared storefront modules — the catalogue, prices, discount rules and validation,
 * so the store and the API always agree. They are copies of the storefront's files in
 * backend/storefront/, refreshed from frontend/src by `npm run sync:storefront`
 * (which also runs by itself before `npm run dev` / `npm start`). Node 24 strips the
 * TypeScript itself.
 */
export {
  allProducts,
  builtinCatalogueProducts,
  catalogueProducts,
} from '../../storefront/data/catalogue.ts'
export { catalogueApplicationGroups } from '../../storefront/data/catalogue-groups.ts'
export { getProductDetails } from '../../storefront/data/product-details.ts'
export { getProductImage, productImageAssets } from '../../storefront/data/product-images.ts'
export * as pricing from '../../storefront/lib/reseller-pricing.ts'
export {
  REVIEW_CATEGORIES,
  DEVELOPMENT_REVIEW_CATEGORIES,
  reviewCategoryLabel,
} from '../../storefront/lib/review-types.ts'
export { validateReviewSubmission } from '../../storefront/lib/review-validation.ts'
export { validateRegistration, normalizeHttpUrl } from '../../storefront/lib/reseller-validation.ts'
