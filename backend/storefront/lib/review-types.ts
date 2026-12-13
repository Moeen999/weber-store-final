// Copied from frontend/src/lib/review-types.ts by `npm run sync:storefront` — edit the storefront's file, not this one.
export const REVIEW_CATEGORIES = [
  { label: 'Digital Products & Subscriptions', value: 'digital_products' },
  { label: 'Software Development Services', value: 'software_development' },
  { label: 'Website Development', value: 'website_development' },
  { label: 'Mobile App Development', value: 'mobile_app_development' },
  { label: 'E-Commerce Development', value: 'ecommerce_development' },
  { label: 'UI/UX Design', value: 'ui_ux_design' },
  { label: 'Other Services', value: 'other_services' },
] as const

export type ReviewCategory = (typeof REVIEW_CATEGORIES)[number]['value']

export const DEVELOPMENT_REVIEW_CATEGORIES: ReviewCategory[] = [
  'software_development',
  'website_development',
  'mobile_app_development',
  'ecommerce_development',
  'ui_ux_design',
]

export const reviewCategoryLabel = (value: string) =>
  REVIEW_CATEGORIES.find((category) => category.value === value)?.label ?? 'Other Services'

export type PublicReview = {
  id: string | number
  customerName: string
  category: ReviewCategory
  categoryLabel: string
  productOrService: string
  rating: number
  title: string
  review: string
  verifiedPurchase: boolean
  submittedAt: string
}

export type ReviewSummary = {
  average: number
  total: number
  distribution: Record<1 | 2 | 3 | 4 | 5, number>
}

export type PublicReviewsResponse = {
  reviews: PublicReview[]
  summary: ReviewSummary
  page: number
  totalPages: number
  totalDocs: number
}
