import type { MetadataRoute } from 'next'

const baseUrl = 'https://weber-store.vercel.app'

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    '',
    '/our-story',
    '/about',
    '/services',
    '/development',
    '/reviews',
    '/privacy-policy',
    '/process',
    '/catalogue',
    '/catalogue/microsoft-keys',
    '/bulk-pricing',
    '/contact',
    '/customer-guide',
    '/track-order',
    '/reseller/apply',
    '/reseller/login',
  ]

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    changeFrequency: route === '/catalogue' ? 'weekly' : 'monthly',
    priority: route === '' ? 1 : route === '/our-story' ? 0.9 : 0.7,
  }))
}
