import type { Admin, Order, OrderStatus, OrdersQuery, OrdersResult, Product, ProductInput } from './types'

/**
 * Where the admin API (admin-backend/) lives. Empty means "the same address as the
 * portal": the Vite dev server then forwards /api to http://localhost:5001. On Vercel
 * set VITE_API_URL to the admin API's address, e.g. https://admin-api-weber.vercel.app
 */
export const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

export type ToastTone = 'ok' | 'error'
export type Notify = (message: string, tone?: ToastTone) => void

export class ApiError extends Error {
  status: number
  /** Field name → message, for forms. */
  errors: Record<string, string>

  constructor(status: number, message: string, errors: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

export const messageOf = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Something went wrong. Please try again.'

let unauthorizedHandler: (() => void) | null = null

/** Registers what to do when the API answers 401 — the session has ended. Returns an unregister function. */
export function onUnauthorized(handler: () => void) {
  unauthorizedHandler = handler
  return () => {
    unauthorizedHandler = null
  }
}

let notifyHandler: Notify | null = null

/** Hands the app's toast function to helpers that run outside React (see openProof). */
export function onNotify(handler: Notify) {
  notifyHandler = handler
  return () => {
    notifyHandler = null
  }
}

/* ---------- session ---------- */

// When the portal and the API live on different sites, browsers (Safari always, others
// in private windows) refuse the session cookie. The API then hands the session token to
// the portal in the sign-in answer, and the portal sends it back as a bearer token.
const SESSION_KEY = 'weber-admin-session'

const readSession = () => {
  try {
    return localStorage.getItem(SESSION_KEY)
  } catch {
    return null
  }
}

let sessionToken: string | null = readSession()

function storeSession(token: string | null) {
  sessionToken = token
  try {
    if (token) localStorage.setItem(SESSION_KEY, token)
    else localStorage.removeItem(SESSION_KEY)
  } catch {
    // Storage unavailable: the session then only lasts until the page is reloaded.
  }
}

type ErrorBody = { error?: string; message?: string; errors?: Record<string, string> }

async function request<T>(method: 'GET' | 'POST' | 'PATCH' | 'DELETE', path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}
  if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`
  if (body !== undefined && !(body instanceof FormData)) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: 'include',
      ...(Object.keys(headers).length ? { headers } : {}),
      ...(body instanceof FormData ? { body } : body !== undefined ? { body: JSON.stringify(body) } : {}),
    })
  } catch {
    throw new ApiError(
      0,
      `The admin API could not be reached (${API_BASE || 'this site'}). Check the API address and that the API lists the portal under CORS_ORIGIN.`,
    )
  }

  const data = (await response.json().catch(() => null)) as (ErrorBody & T) | null
  if (!response.ok) {
    if (response.status === 401 && !path.endsWith('/auth/login')) {
      storeSession(null)
      unauthorizedHandler?.()
    }
    const problem = data as ErrorBody | null
    throw new ApiError(
      response.status,
      problem?.message ?? problem?.error ?? `The request failed (HTTP ${response.status}).`,
      problem?.errors ?? {},
    )
  }
  return data as T
}

const productBody = (data: Partial<ProductInput>, image?: File | null) => {
  if (!image) return data
  const form = new FormData()
  form.set('data', JSON.stringify(data))
  form.set('image', image)
  return form
}

export const api = {
  me: () => request<{ ok: true; admin: Admin }>('GET', '/api/admin/auth/me'),
  login: async (input: { email: string; password: string; remember: boolean }) => {
    const result = await request<{ ok: true; admin: Admin; token?: string }>('POST', '/api/admin/auth/login', input)
    // A token only arrives when the API is on another site; otherwise the session is the cookie.
    storeSession(result.token ?? null)
    return result
  },
  logout: async () => {
    try {
      return await request<{ ok: true }>('POST', '/api/admin/auth/logout')
    } finally {
      storeSession(null)
    }
  },

  products: () => request<{ ok: true; storeUrl: string; products: Product[] }>('GET', '/api/admin/products'),
  createProduct: (data: ProductInput, image?: File | null) =>
    request<{ ok: true; product: Product }>('POST', '/api/admin/products', productBody(data, image)),
  updateProduct: (productId: number, data: Partial<ProductInput>, image?: File | null) =>
    request<{ ok: true; product: Product }>('PATCH', `/api/admin/products/${productId}`, productBody(data, image)),
  deleteProduct: (productId: number) => request<{ ok: true }>('DELETE', `/api/admin/products/${productId}`),

  orders: (query: OrdersQuery) =>
    request<OrdersResult>('GET', `/api/admin/orders?${new URLSearchParams({
      status: query.status,
      q: query.q,
      page: String(query.page),
      perPage: String(query.perPage),
    })}`),
  updateOrder: (id: string, status: OrderStatus, note: string) =>
    request<{ ok: true; order: Order }>('PATCH', `/api/admin/orders/${id}`, { status, note }),
  proofLink: (submissionId: string) =>
    request<{ ok: true; url: string }>('GET', `/api/admin/payment-submissions/${submissionId}/proof?format=json`),
}

/**
 * Opens a customer's payment screenshot in a new tab. A plain link cannot carry the
 * session once the API lives on another site, so the API is asked for the picture's
 * address first. Call it straight from a click handler.
 */
export async function openProof(submissionId: string) {
  // Opening the tab inside the click keeps the pop-up blockers quiet.
  const tab = window.open('', '_blank')
  if (tab) tab.opener = null
  try {
    const { url } = await api.proofLink(submissionId)
    const target = /^https?:\/\//i.test(url) ? url : `${API_BASE}${url}`
    if (tab) {
      tab.location.replace(target)
    } else if (!window.open(target, '_blank', 'noopener')) {
      throw new ApiError(0, 'Allow pop-ups for this site to see the payment proof.')
    }
  } catch (error) {
    tab?.close()
    notifyHandler?.(messageOf(error), 'error')
  }
}
