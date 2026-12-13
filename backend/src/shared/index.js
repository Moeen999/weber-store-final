/**
 * Shared storefront modules — the catalogue, prices, discount rules and validation,
 * so the store and the API always agree. They are copies of the storefront's files in
 * backend/storefront/ (converted to plain JavaScript), refreshed from frontend/src by
 * `npm run sync:storefront` — which also runs by itself before `npm run dev` /
 * `npm start`.
 */
export {
  allProducts,
  builtinCatalogueProducts,
  catalogueProducts,
} from '../../storefront/data/catalogue.js'
export { catalogueApplicationGroups } from '../../storefront/data/catalogue-groups.js'
export { getProductDetails } from '../../storefront/data/product-details.js'
export { getProductImage, productImageAssets } from '../../storefront/data/product-images.js'
export * as pricing from '../../storefront/lib/reseller-pricing.js'
export {
  REVIEW_CATEGORIES,
  DEVELOPMENT_REVIEW_CATEGORIES,
  reviewCategoryLabel,
} from '../../storefront/lib/review-types.js'
export { validateReviewSubmission } from '../../storefront/lib/review-validation.js'
export { validateRegistration, normalizeHttpUrl } from '../../storefront/lib/reseller-validation.js'
