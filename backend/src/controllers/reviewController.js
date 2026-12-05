import { Review } from '../models/Review.js'
import { clientIp, plain } from '../lib/request.js'
import { sha256 } from '../lib/auth.js'
import { asyncHandler } from '../middleware/error.js'
import { notifyNewReview } from '../services/alerts.js'
import {
  DEVELOPMENT_REVIEW_CATEGORIES,
  reviewCategoryLabel,
  validateReviewSubmission,
} from '../shared/index.js'

const SORTS = {
  recent: [['createdAt', -1]],
  oldest: [['createdAt', 1]],
  highest: [['rating', -1], ['createdAt', -1]],
  lowest: [['rating', 1], ['createdAt', -1]],
}

/** Filters shared by the public list ("all" returns every approved review). */
const categoryFilter = (category) => {
  if (category === 'digital') return { category: 'digital_products' }
  if (category === 'development') return { category: { $in: DEVELOPMENT_REVIEW_CATEGORIES } }
  if (category === 'other') return { category: 'other_services' }
  return null
}

/** GET /api/reviews?rating=&category=&sort=&page=&limit= — approved reviews + rating summary. */
export const listReviews = asyncHandler(async (req, res) => {
  try {
    const url = new URL(req.originalUrl, 'http://localhost')
    const rating = Number(url.searchParams.get('rating'))
    const category = url.searchParams.get('category') ?? 'all'
    const sortKey = url.searchParams.get('sort')
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1)
    const limit = Math.min(24, Math.max(1, Number(url.searchParams.get('limit')) || 12))

    const filter = { status: 'approved' }
    if (Number.isInteger(rating) && rating >= 1 && rating <= 5) filter.rating = rating
    const extra = categoryFilter(category)
    if (extra) Object.assign(filter, extra)

    const [summary, reviews, totalDocs] = await Promise.all([
      Review.find({ status: 'approved' }, 'rating').lean(),
      Review.find(filter)
        .sort(SORTS[sortKey] ?? SORTS.recent)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Review.countDocuments(filter),
    ])

    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    let totalRating = 0
    for (const review of summary) {
      const value = Number(review.rating)
      if (value >= 1 && value <= 5) {
        distribution[value] += 1
        totalRating += value
      }
    }
    const total = summary.length

    return res.set('Cache-Control', 'private, no-store, max-age=0').json({
      reviews: reviews.map((review) => ({
        id: String(review._id),
        customerName: String(review.customerName ?? ''),
        category: review.category,
        categoryLabel: reviewCategoryLabel(String(review.category ?? '')),
        productOrService: String(review.productOrService ?? ''),
        rating: Number(review.rating),
        title: String(review.title ?? ''),
        review: String(review.review ?? ''),
        verifiedPurchase: review.verifiedPurchase === true,
        submittedAt: review.createdAt?.toISOString?.() ?? String(review.createdAt ?? ''),
      })),
      summary: {
        average: total ? Number((totalRating / total).toFixed(1)) : 0,
        total,
        distribution,
      },
      page,
      totalPages: Math.max(1, Math.ceil(totalDocs / limit)),
      totalDocs,
    })
  } catch (error) {
    console.error('[reviews]', error instanceof Error ? error.message : error)
    return res
      .status(500)
      .json({ ok: false, message: 'Customer reviews are temporarily unavailable.' })
  }
})

/** POST /api/reviews — saves a review as pending (published after admin approval). */
export const createReview = asyncHandler(async (req, res) => {
  try {
    const validation = validateReviewSubmission(req.body ?? null)
    if (!validation.valid) {
      return res.status(400).json({ ok: false, errors: validation.errors })
    }

    const fingerprint = sha256(`${clientIp(req)}|${validation.data.email}`)
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)
    const recent = await Review.countDocuments({
      createdAt: { $gte: oneHourAgo },
      submissionFingerprint: fingerprint,
    })
    if (recent >= 3) {
      res.set('Retry-After', '3600')
      return res.status(429).json({
        ok: false,
        message: 'Too many review submissions. Please try again in about an hour.',
      })
    }

    const data = validation.data
    const submittedAt = new Date()
    const review = await Review.create({
      customerName: data.fullName,
      customerEmail: data.email,
      category: data.category,
      productOrService: data.productOrService,
      rating: data.rating,
      title: data.title,
      review: data.review,
      orderReference: data.orderReference || '',
      status: 'pending',
      verifiedPurchase: false,
      consentConfirmed: true,
      consentedAt: submittedAt,
      submissionFingerprint: fingerprint,
    })
    notifyNewReview(plain(review))

    return res.status(201).json({
      ok: true,
      message: 'Your review has been submitted successfully and will appear after moderation.',
    })
  } catch (error) {
    console.error('[reviews]', error instanceof Error ? error.message : error)
    return res.status(500).json({
      ok: false,
      message: 'Your review could not be saved. Please check your details and try again.',
    })
  }
})
