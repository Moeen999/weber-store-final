import type { Metadata } from 'next'
import Storefront from '@/components/Storefront'

const title = 'Our Story | Weber Digital Products & Subscriptions Since 2021'
const description =
  "Discover Weber's journey since 2021. Explore our mission, vision, and commitment to premium digital products, quality, security, and reliability."
const canonical = 'https://weber-store.vercel.app/our-story'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical },
  keywords: [
    'Weber Store Our Story',
    'Weber digital products',
    'Weber Store since 2021',
    'Premium digital subscriptions',
    'Digital products store',
    'Professional digital tools',
    'Creative software subscriptions',
    'Productivity tools',
    'Online subscription services',
    'Quality digital products',
    'Digital shopping experience',
  ],
  openGraph: {
    type: 'website',
    title: 'Our Story — Weber Store Since 2021',
    description:
      'Explore the story behind Weber Store, our journey since 2021, and our commitment to quality, security, reliability, and modern digital experiences.',
    url: canonical,
    siteName: 'Weber Store',
    images: [
      {
        url: '/assets/weber-logo-original.png',
        width: 1075,
        height: 205,
        alt: 'Weber Store',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Our Story — Weber Store Since 2021',
    description:
      'Explore the story behind Weber Store, our journey since 2021, and our commitment to quality, security, reliability, and modern digital experiences.',
    images: ['/assets/weber-logo-original.png'],
  },
}

const structuredData = [
  {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Weber Store',
    alternateName: 'WEBER',
    url: 'https://weber-store.vercel.app/',
    logo: `${process.env.NEXT_PUBLIC_SITE_URL}/assets/weber-logo-original.png`,
    foundingDate: '2021',
    email: 'weberzstore@gmail.com',
    sameAs: ['https://www.instagram.com/weberzstore/'],
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+92-309-8367805',
      contactType: 'customer support',
      availableLanguage: 'English',
    },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: title,
    description,
    url: canonical,
    isPartOf: {
      '@type': 'WebSite',
      name: 'Weber Store',
      url: 'https://weber-store.vercel.app/',
    },
    about: {
      '@type': 'Organization',
      name: 'Weber Store',
      foundingDate: '2021',
    },
  },
]

export default function OurStoryRoute() {
  return (
    <>
      <Storefront initialPage="story" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
    </>
  )
}
