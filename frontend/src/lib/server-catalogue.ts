import { applyLiveCatalogue, type CataloguePayload } from '@/lib/catalogue-live'

const backendUrl = (process.env.BACKEND_URL || 'http://localhost:5000').replace(/\/+$/, '')

let lastKnown: CataloguePayload | null = null

/**
 * The live catalogue from the API, or null when the API cannot be reached — the
 * storefront then keeps the built-in catalogue in `src/data`.
 *
 * Next.js caches the answer for a short while and drops that cache when the API
 * calls `/api/revalidate` after the admin changes a product.
 */
export async function fetchLiveCatalogue(): Promise<CataloguePayload | null> {
  try {
    const response = await fetch(`${backendUrl}/api/catalogue`, {
      next: { revalidate: 30, tags: ['catalogue'] },
    })
    if (!response.ok) throw new Error(`API answered ${response.status}`)
    const data = (await response.json()) as CataloguePayload & { ok?: boolean }
    if (!data.ok || !Array.isArray(data.products) || !data.products.length) {
      throw new Error('API returned no catalogue')
    }
    lastKnown = data
    return data
  } catch (error) {
    console.warn('[catalogue] using the built-in catalogue:', (error as Error).message)
    return lastKnown
  }
}

/**
 * Loads the catalogue and makes it live. Returns the payload so it can be handed
 * to the client, which has to apply it as well before its first render.
 */
export async function loadCatalogue(): Promise<CataloguePayload | null> {
  const payload = await fetchLiveCatalogue()
  applyLiveCatalogue(payload)
  return payload
}
