import type { Metadata } from 'next'
import Storefront from '@/components/Storefront'

const title = 'Software Development & IT Services | Weber Store'
const description =
  'Explore Weber Store software development services, including website development, e-commerce solutions, mobile apps, custom software, UI/UX design, API integration, and business automation.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/development' },
  keywords: [
    'Software Development Services',
    'Website Development',
    'E-Commerce Website Development',
    'Custom Software Development',
    'Mobile App Development',
    'UI/UX Design Services',
    'Web Application Development',
    'Business Automation',
    'IT Solutions',
    'Software Maintenance',
  ],
  openGraph: {
    type: 'website',
    title,
    description,
    url: '/development',
    siteName: 'Weber Store',
    images: [
      {
        url: '/assets/weber-logo-original.png',
        width: 1075,
        height: 205,
        alt: 'Weber Store software development and digital solutions',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: ['/assets/weber-logo-original.png'],
  },
}

export default function DevelopmentRoute() {
  return <Storefront initialPage="development" />
}
