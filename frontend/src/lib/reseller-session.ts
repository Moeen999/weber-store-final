import 'server-only'
import { headers } from 'next/headers'

const backendUrl = (process.env.BACKEND_URL || 'http://localhost:5000').replace(/\/+$/, '')

export type SessionReseller = {
  id: string
  fullName: string
  businessName: string
  email: string
  resellerId: string
  whatsappNumber: string
  country: string
  website: string | null
}

/**
 * Resolves the visitor's reseller session for server components. Sessions are
 * owned by the backend API, so the request cookie is forwarded to
 * `GET /api/reseller/me`. Returns null when there is no valid, active session.
 */
export async function getCurrentReseller(): Promise<SessionReseller | null> {
  const cookie = (await headers()).get('cookie')
  if (!cookie?.includes('app-session=')) return null
  try {
    const response = await fetch(`${backendUrl}/api/reseller/me`, {
      headers: { cookie },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) return null
    const { user } = (await response.json()) as { user: SessionReseller | null }
    return user ?? null
  } catch {
    return null
  }
}
