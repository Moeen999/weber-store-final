import type { Metadata } from 'next'
import Storefront from '@/components/Storefront'

const title = 'Privacy Policy & Terms and Conditions | Weber Store'
const description =
  "Read Weber Store's Privacy Policy and Terms and Conditions covering customer data, digital subscriptions, payments, refunds, reseller services, and software development."

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/privacy-policy' },
  openGraph: {
    type: 'website',
    title,
    description,
    url: '/privacy-policy',
    siteName: 'Weber Store',
  },
}

export default function PrivacyPolicyRoute() {
  return <Storefront initialPage="privacy" />
}
