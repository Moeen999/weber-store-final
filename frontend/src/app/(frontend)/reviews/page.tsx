import type { Metadata } from 'next'
import Storefront from '@/components/Storefront'

export const metadata: Metadata = {
  title: 'Customer Reviews & Feedback | Weber Store',
  description:
    'Read genuine Weber Store customer reviews and share your experience with our digital products, premium subscriptions, software development, and IT services.',
  alternates: { canonical: '/reviews' },
  openGraph: {
    type: 'website',
    title: 'Customer Reviews & Feedback | Weber Store',
    description: 'Read genuine customer feedback and share your Weber Store experience.',
    url: '/reviews',
    siteName: 'Weber Store',
  },
}

export default function CustomerReviewsRoute() {
  return <Storefront initialPage="reviews" />
}
