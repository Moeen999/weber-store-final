import type { Admin, Order, OrderStatus, OrdersQuery, OrdersResult, Product, ProductInput } from './types'

/** Where the API lives. Empty means same origin: the API serves the portal at /admin, and Vite proxies /api in development. */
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

type ErrorBody = { error?: string; message?: string; errors?: Record<string, string> }

async function request<T>(method: 'GET' | 'POST' | 'PATCH' | 'DELETE', path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: 'include',
      ...(body instanceof FormData
        ? { body }
        : body !== undefined
          ? { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }
          : {}),
    })
  } catch {
    throw new ApiError(0, 'The server could not be reached. Check your connection and that the API is running.')
  }

  const data = (await response.json().catch(() => null)) as (ErrorBody & T) | null
  if (!response.ok) {
    if (response.status === 401 && !path.endsWith('/auth/login')) unauthorizedHandler?.()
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
  login: (input: { email: string; password: string; remember: boolean }) =>
    request<{ ok: true; admin: Admin }>('POST', '/api/admin/auth/login', input),
  logout: () => request<{ ok: true }>('POST', '/api/admin/auth/logout'),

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
}

/** URL of a customer's payment screenshot (opens in a new tab; the API redirects to Cloudinary). */
export const proofUrl = (submissionId: string) =>
  `${API_BASE}/api/admin/payment-submissions/${submissionId}/proof`
