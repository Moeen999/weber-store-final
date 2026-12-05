'use client'

import { Libertinus_Sans } from 'next/font/google'
import { type FormEvent, useCallback, useEffect, useState } from 'react'
import {
  REVIEW_CATEGORIES,
  type PublicReview,
  type PublicReviewsResponse,
  type ReviewSummary,
} from '@/lib/review-types'

const libertinusSans = Libertinus_Sans({
  subsets: ['latin'],
  weight: '400',
})

const emptySummary: ReviewSummary = {
  average: 0,
  total: 0,
  distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
}

const ratingLabels = ['Very Poor', 'Poor', 'Average', 'Good', 'Excellent']

function Stars({ rating, label }: { rating: number; label?: string }) {
  return (
    <span className="reviews-stars" aria-label={label ?? `${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <i className={star <= rating ? 'filled' : ''} key={star}>
          ★
        </i>
      ))}
    </span>
  )
}

function ReviewCard({ review }: { review: PublicReview }) {
  return (
    <article className="customer-review-card">
      <div className="customer-review-card-top">
        <Stars rating={review.rating} />
        <time dateTime={review.submittedAt}>
          {new Date(review.submittedAt).toLocaleDateString('en-US', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
        </time>
      </div>
      <span className="customer-review-category">{review.categoryLabel}</span>
      <h3>{review.title}</h3>
      <p>{review.review}</p>
      <div className="customer-review-author">
        <span>{review.customerName.slice(0, 1).toUpperCase()}</span>
        <div>
          <strong>{review.customerName}</strong>
          <small>{review.productOrService}</small>
        </div>
        {review.verifiedPurchase && <b>Verified Purchase</b>}
      </div>
    </article>
  )
}

export default function CustomerReviewsPage() {
  const [rating, setRating] = useState(0)
  const [ratingFilter, setRatingFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [sort, setSort] = useState('recent')
  const [page, setPage] = useState(1)
  const [reviews, setReviews] = useState<PublicReview[]>([])
  const [summary, setSummary] = useState<ReviewSummary>(emptySummary)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const loadReviews = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    const params = new URLSearchParams({
      page: String(page),
      limit: '12',
      sort,
      category: categoryFilter,
    })
    if (ratingFilter !== 'all') params.set('rating', ratingFilter)
    try {
      const response = await fetch(`/api/reviews?${params}`, { cache: 'no-store' })
      const result = (await response.json()) as PublicReviewsResponse & { message?: string }
      if (!response.ok) throw new Error(result.message || 'Reviews could not be loaded.')
      setReviews(result.reviews)
      setSummary(result.summary)
      setTotalPages(result.totalPages || 1)
    } catch (error) {
      setReviews([])
      setLoadError(error instanceof Error ? error.message : 'Reviews could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [categoryFilter, page, ratingFilter, sort])

  useEffect(() => {
    void loadReviews()
  }, [loadReviews])

  const changeFilters = (change: () => void) => {
    setPage(1)
    change()
  }

  const submitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormErrors({})
    setSubmitted(false)
    if (!rating) {
      setFormErrors({ rating: 'Please select a star rating.' })
      document.getElementById('review-rating')?.focus()
      return
    }

    const form = event.currentTarget
    const data = new FormData(form)
    setSubmitting(true)
    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: data.get('fullName'),
          email: data.get('email'),
          category: data.get('category'),
          productOrService: data.get('productOrService'),
          rating,
          title: data.get('title'),
          review: data.get('review'),
          orderReference: data.get('orderReference'),
          consent: data.get('consent') === 'on',
          website: data.get('website'),
        }),
      })
      const result = (await response.json()) as {
        ok?: boolean
        message?: string
        errors?: Record<string, string>
      }
      if (!response.ok || !result.ok) {
        setFormErrors(
          result.errors ?? { form: result.message || 'Your review could not be saved.' },
        )
        return
      }
      form.reset()
      setRating(0)
      setSubmitted(true)
    } catch {
      setFormErrors({ form: 'Your review could not be saved. Please try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="reviews-page">
      <section className="reviews-hero page-shell">
        <div>
          <span className="eyebrow">CUSTOMER FEEDBACK &amp; EXPERIENCES</span>
          <h1 style={{ fontFamily: libertinusSans.style.fontFamily, fontWeight: 400 }}>
            Your Experience Matters to Us
          </h1>
          <p>
            At Weber Store, we believe that every customer experience helps us improve. Whether
            you&apos;ve purchased a premium digital subscription or explored our development
            services, we&apos;d love to hear your feedback. Share your experience, rate our
            services, and help others make informed decisions.
          </p>
          <strong>Real Experiences. Genuine Feedback. Better Services.</strong>
          <div className="reviews-hero-actions">
            <a className="button button-dark" href="#write-review">
              Write a Review <span>→</span>
            </a>
            <a className="button button-outline" href="#published-reviews">
              Explore Reviews <span>→</span>
            </a>
          </div>
        </div>
        <div className="reviews-hero-art" aria-label="Customer rating illustration">
          <span className="reviews-hero-glow" />
          <div className="reviews-rating-card">
            <small>CUSTOMER EXPERIENCE</small>
            <div>★★★★★</div>
            <strong>{summary.total ? `${summary.average} / 5` : 'YOUR VOICE'}</strong>
            <p>
              {summary.total
                ? `${summary.total} published review${summary.total === 1 ? '' : 's'}`
                : 'Share a genuine experience'}
            </p>
          </div>
          <span className="reviews-float-quote">“</span>
          <span className="reviews-float-check">✓</span>
        </div>
      </section>

      <section className="reviews-summary-section">
        <div className="page-shell">
          {!summary.total ? (
            <div className="reviews-first-state">
              <span>☆</span>
              <div>
                <small>CUSTOMER REVIEWS</small>
                <h2>Be the First to Share Your Experience!</h2>
                <p>
                  Published ratings and distribution will appear here after genuine reviews are
                  approved.
                </p>
              </div>
              <a href="#write-review">Write the first review →</a>
            </div>
          ) : (
            <div className="reviews-summary">
              <div className="reviews-average">
                <span>OVERALL RATING</span>
                <strong>{summary.average.toFixed(1)}</strong>
                <Stars
                  rating={Math.round(summary.average)}
                  label={`${summary.average} average rating out of 5`}
                />
                <p>
                  Based on {summary.total} published review{summary.total === 1 ? '' : 's'}
                </p>
              </div>
              <div className="reviews-distribution">
                {[5, 4, 3, 2, 1].map((value) => {
                  const count = summary.distribution[value as 1 | 2 | 3 | 4 | 5]
                  const percentage = summary.total ? Math.round((count / summary.total) * 100) : 0
                  return (
                    <div key={value}>
                      <span>{value} star</span>
                      <i>
                        <b style={{ width: `${percentage}%` }} />
                      </i>
                      <strong>{count}</strong>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      <section id="published-reviews" className="published-reviews page-shell">
        <div className="reviews-section-head">
          <div>
            <span className="eyebrow">APPROVED CUSTOMER REVIEWS</span>
            <h2>Real Feedback From Weber Customers</h2>
            <p>Only reviews approved through moderation are displayed publicly.</p>
          </div>
          <div className="reviews-filters">
            <label>
              Rating
              <select
                value={ratingFilter}
                onChange={(event) => changeFilters(() => setRatingFilter(event.target.value))}
              >
                <option value="all">All Ratings</option>
                {[5, 4, 3, 2, 1].map((value) => (
                  <option value={value} key={value}>
                    {value} Stars
                  </option>
                ))}
              </select>
            </label>
            <label>
              Category
              <select
                value={categoryFilter}
                onChange={(event) => changeFilters(() => setCategoryFilter(event.target.value))}
              >
                <option value="all">All Reviews</option>
                <option value="digital">Digital Products</option>
                <option value="development">Development Services</option>
                <option value="other">Other Services</option>
              </select>
            </label>
            <label>
              Sort
              <select
                value={sort}
                onChange={(event) => changeFilters(() => setSort(event.target.value))}
              >
                <option value="recent">Most Recent</option>
                <option value="oldest">Oldest</option>
                <option value="highest">Highest Rated</option>
                <option value="lowest">Lowest Rated</option>
              </select>
            </label>
          </div>
        </div>

        {loading ? (
          <div className="customer-review-grid" aria-label="Loading approved reviews">
            {[1, 2, 3].map((item) => (
              <span className="customer-review-skeleton" key={item} />
            ))}
          </div>
        ) : loadError ? (
          <div className="reviews-list-state error">
            <span>!</span>
            <h3>Reviews unavailable</h3>
            <p>{loadError}</p>
            <button onClick={() => void loadReviews()}>Try again</button>
          </div>
        ) : reviews.length ? (
          <>
            <div className="customer-review-grid">
              {reviews.map((review) => (
                <ReviewCard review={review} key={review.id} />
              ))}
            </div>
            {totalPages > 1 && (
              <nav className="reviews-pagination" aria-label="Customer review pages">
                <button disabled={page === 1} onClick={() => setPage((current) => current - 1)}>
                  Previous
                </button>
                <span>
                  Page {page} of {totalPages}
                </span>
                <button
                  disabled={page === totalPages}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </button>
              </nav>
            )}
          </>
        ) : (
          <div className="reviews-list-state">
            <span>☆</span>
            <h3>No approved reviews match these filters.</h3>
            <p>Try another filter or share your own genuine experience.</p>
            <a href="#write-review">Write a Review</a>
          </div>
        )}
      </section>

      <section id="write-review" className="write-review-section">
        <div className="page-shell write-review-layout">
          <div className="write-review-copy">
            <span className="eyebrow">SHARE YOUR FEEDBACK</span>
            <h2>Share Your Experience With Weber Store</h2>
            <p>
              Your feedback helps us improve our services and helps other customers learn from real
              experiences.
            </p>
            <div>
              <span>01</span>
              <p>Every submission is securely saved as pending.</p>
              <span>02</span>
              <p>Reviews are checked fairly before publication.</p>
              <span>03</span>
              <p>Your email and order reference are never public.</p>
            </div>
          </div>

          {submitted ? (
            <div className="review-success" role="status">
              <span>✓</span>
              <h2>Thank You for Your Feedback!</h2>
              <p>Your review has been submitted successfully and will appear after moderation.</p>
              <button className="button button-dark" onClick={() => setSubmitted(false)}>
                Write Another Review
              </button>
            </div>
          ) : (
            <form className="review-form" onSubmit={submitReview} noValidate>
              <div className="review-form-row">
                <label>
                  Full Name
                  <input name="fullName" required placeholder="Enter your name" />
                  {formErrors.fullName && <small>{formErrors.fullName}</small>}
                </label>
                <label>
                  Email Address
                  <input
                    name="email"
                    required
                    type="email"
                    placeholder="Enter your email address"
                  />
                  {formErrors.email && <small>{formErrors.email}</small>}
                </label>
              </div>
              <div className="review-form-row">
                <label>
                  Service Category
                  <select name="category" required defaultValue="">
                    <option value="" disabled>
                      Select a category
                    </option>
                    {REVIEW_CATEGORIES.map((category) => (
                      <option value={category.value} key={category.value}>
                        {category.label}
                      </option>
                    ))}
                  </select>
                  {formErrors.category && <small>{formErrors.category}</small>}
                </label>
                <label>
                  Product or Service Name
                  <input
                    name="productOrService"
                    required
                    placeholder="Which product or service did you use?"
                  />
                  {formErrors.productOrService && <small>{formErrors.productOrService}</small>}
                </label>
              </div>
              <fieldset className="review-rating-field" id="review-rating" tabIndex={-1}>
                <legend>Your Rating</legend>
                <div>
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      type="button"
                      className={value <= rating ? 'selected' : ''}
                      aria-label={`${value} star${value === 1 ? '' : 's'} — ${ratingLabels[value - 1]}`}
                      aria-pressed={rating === value}
                      onClick={() => setRating(value)}
                      key={value}
                    >
                      ★
                    </button>
                  ))}
                  <span>
                    {rating
                      ? `${rating} Star${rating === 1 ? '' : 's'} — ${ratingLabels[rating - 1]}`
                      : 'Select a rating'}
                  </span>
                </div>
                {formErrors.rating && <small>{formErrors.rating}</small>}
              </fieldset>
              <label>
                Review Title
                <input name="title" required placeholder="Give your review a short title" />
                {formErrors.title && <small>{formErrors.title}</small>}
              </label>
              <label>
                Your Review
                <textarea
                  name="review"
                  required
                  rows={7}
                  placeholder="Tell us about your experience with Weber Store..."
                />
                {formErrors.review && <small>{formErrors.review}</small>}
              </label>
              <label>
                Order Reference <span>(optional)</span>
                <input
                  name="orderReference"
                  placeholder="Order ID for purchase verification, if available"
                />
              </label>
              <label className="review-honeypot" aria-hidden="true">
                Website
                <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
              <label className="review-consent">
                <input name="consent" type="checkbox" />
                <span>
                  I confirm this review reflects my genuine experience and agree that my name,
                  rating, and review may be displayed publicly.
                </span>
              </label>
              {formErrors.consent && (
                <small className="review-field-error">{formErrors.consent}</small>
              )}
              {formErrors.form && (
                <p className="review-form-error" role="alert">
                  {formErrors.form}
                </p>
              )}
              <button className="button button-dark" type="submit" disabled={submitting}>
                {submitting ? 'Saving Your Review…' : 'Submit My Review'} <span>→</span>
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  )
}
