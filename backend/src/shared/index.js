/**
 * Shared frontend modules — imported directly from the Next.js `src/` tree so
 * prices, discount rules and validation live in exactly one place.
 * (Resolved by src/config/ts-hooks.mjs; types are stripped natively by Node 24.)
 */
export {
  allProducts,
  builtinCatalogueProducts,
  catalogueProducts,
} from '../../../frontend/src/data/catalogue.ts'
export { catalogueApplicationGroups } from '../../../frontend/src/data/catalogue-groups.ts'
export { getProductDetails } from '../../../frontend/src/data/product-details.ts'
export { getProductImage, productImageAssets } from '../../../frontend/src/data/product-images.ts'
export * as pricing from '../../../frontend/src/lib/reseller-pricing.ts'
export {
  REVIEW_CATEGORIES,
  DEVELOPMENT_REVIEW_CATEGORIES,
  reviewCategoryLabel,
} from '../../../frontend/src/lib/review-types.ts'
export { validateReviewSubmission } from '../../../frontend/src/lib/review-validation.ts'
export { validateRegistration, normalizeHttpUrl } from '../../../frontend/src/lib/reseller-validation.ts'
