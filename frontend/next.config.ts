import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const makePublicPreviewOrigin = (() => {
  const publicURL = process.env.FIGMA_PUBLIC_URL
  if (!publicURL) return undefined

  try {
    // Next.js expects host[:port] entries rather than full URL origins.
    return new URL(publicURL).host
  } catch {
    return undefined
  }
})()

// Absolute base for canonical / social-preview URLs. Outside Figma's hosting the
// deployment target supplies it: Vercel exposes its domains at build time.
const makeSiteUrl = (() => {
  if (process.env.FIGMA_PUBLIC_URL) return process.env.FIGMA_PUBLIC_URL
  for (const host of [
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_URL,
  ]) {
    if (host) return `https://${host}`
  }
  return 'http://localhost:3000'
})()

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(dirname),
  },
  // Every storefront API call is served by the Express backend in `backend/`.
  // Proxying keeps requests same-origin, so the reseller session cookie and
  // payment uploads keep working without any CORS setup.
  async rewrites() {
    const backend = (process.env.BACKEND_URL || 'http://localhost:5000').replace(/\/+$/, '')
    const proxied = [
      '/api/ai-support',
      '/api/checkout/orders',
      '/api/orders/track',
      '/api/payment/options',
      '/api/payment/submit',
      '/api/reseller/register',
      '/api/reseller/login',
      '/api/reseller/logout',
      '/api/reseller/me',
      '/api/reseller/orders',
      '/api/reseller/forgot-password',
      '/api/reseller/reset-password',
      '/api/reseller/bulk-request',
      '/api/reviews',
    ]
    return proxied.map((source) => ({ source, destination: `${backend}${source}` }))
  },
  // Basic browser protections, applied to every response. No framing policy on
  // purpose, so the site can still be shown inside previews.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
        ],
      },
    ]
  },
  images: {
    loader: 'custom',
    loaderFile: './figma-image-loader.ts',
  },
  // Don't block publishing or preview deploys on errors if the emitted JS is valid
  typescript: {
    ignoreBuildErrors: true,
  },
  // `next dev` serves the Make preview at a per-sandbox cross-origin host. Next
  // blocks its dev resources (`/_next/*`, HMR WebSocket, internal endpoints)
  // unless the origin is listed here, and a blocked HMR socket stalls Turbopack
  // so the Payload `/admin` panel renders blank in the preview iframe.
  // Dev-only - ignored by `next build`.
  //
  allowedDevOrigins: makePublicPreviewOrigin ? [makePublicPreviewOrigin] : [],
  // Prerender source maps add ~100 MB per static build worker
  enablePrerenderSourceMaps: false,
  experimental: {
    agentUpgrade: 'security',
    // Caps static build workers (~250-380 MB each) to lower `next build` peak memory
    cpus: 2,
    // Payload Admin uses Next Server Actions. In the Make preview proxy, the
    // browser origin is the public sandbox host while `x-forwarded-host` points
    // at the local dev server. Allow only that exact platform-provisioned host.
    serverActions: {
      allowedOrigins: makePublicPreviewOrigin ? [makePublicPreviewOrigin] : [],
    },
  },
  env: {
    NEXT_PUBLIC_SITE_URL: makeSiteUrl,
    // NOTE: Do not add FIGMA_OAUTH_CLIENT_SECRET, FIGMA_CONTENT_API_ACCESS_KEY,
    // or any other credential here. Values placed in `env` are inlined into
    // the JavaScript bundle by Next.js at build time and become readable by
    // anyone who can load the app's client assets. Server-side code
    // (payload.config.ts, route handlers, server components) can still read
    // these values from `process.env.*` without declaring them here. Only
    // public, non-secret values that explicitly need to be available in
    // browser code should be added - and those should use the `NEXT_PUBLIC_*`
    // naming convention.
    FIGMA_CONTENT_API_CONTENT_SYSTEM_ID: process.env.FIGMA_CONTENT_API_CONTENT_SYSTEM_ID,
    FIGMA_CONTENT_API_URL: process.env.FIGMA_CONTENT_API_URL,
    FIGMA_OAUTH_CLIENT_ID: process.env.FIGMA_OAUTH_CLIENT_ID,
  },
}

export default nextConfig
