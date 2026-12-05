'use client'

import { useEffect, useState } from 'react'
import type { PublicReview, PublicReviewsResponse } from '@/lib/review-types'

function PreviewStars({ rating }: { rating: number }) {
  return (
    <span className="review-preview-stars" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <i className={star <= rating ? 'filled' : ''} key={star}>
          ★
        </i>
      ))}
    </span>
  )
}

export default function ReviewPreview({
  category,
  emptyMessage = 'Be the first to share your experience with Weber Store.',
}: {
  category?: 'development'
  emptyMessage?: string
}) {
  const [reviews, setReviews] = useState<PublicReview[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams({ limit: '3', sort: 'recent' })
    if (category) params.set('category', category)
    fetch(`/api/reviews?${params}`, { signal: controller.signal, cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('Reviews unavailable')
        return response.json() as Promise<PublicReviewsResponse>
      })
      .then((result) => setReviews(result.reviews))
      .catch((error) => {
        if (error instanceof Error && error.name !== 'AbortError') setReviews([])
      })
      .finally(() => setLoading(false))
    return () => controller.abort()
  }, [category])

  if (loading) {
    return (
      <div className="review-preview-grid" aria-label="Loading customer reviews">
        {[1, 2, 3].map((item) => (
          <span className="review-preview-skeleton" key={item} />
        ))}
      </div>
    )
  }

  if (!reviews.length) {
    return (
      <div className="review-preview-empty">
        <span>☆</span>
        <p>{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="review-preview-grid">
      {reviews.map((review) => (
        <article className="review-preview-card" key={review.id}>
          <PreviewStars rating={review.rating} />
          <h3>{review.title}</h3>
          <p>“{review.review}”</p>
          <div>
            <strong>{review.customerName}</strong>
            <small>{review.categoryLabel}</small>
          </div>
        </article>
      ))}
    </div>
  )
}
