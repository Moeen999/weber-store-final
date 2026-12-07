export type Admin = { id: string; email: string; name: string; lastLoginAt: string | null }

export type DetailKey =
  | 'premiumFeatures'
  | 'activationMethod'
  | 'activationRequirements'
  | 'importantNotes'

export type ProductDetails = Record<DetailKey, string[]>

export type Visual = 'pearl' | 'graphite' | 'silver' | 'onyx'

export const VISUALS: { id: Visual; label: string }[] = [
  { id: 'pearl', label: 'Pearl' },
  { id: 'graphite', label: 'Graphite' },
  { id: 'silver', label: 'Silver' },
  { id: 'onyx', label: 'Onyx' },
]

/** A product exactly as `GET /api/admin/products` lists it. */
export type Product = {
  productId: number
  name: string
  brand: string
  category: string
  duration: string
  price: number
  originalPrice: number | null
  rating: number
  reviews: number | null
  delivery: string | null
  badge: string | null
  stock: string | null
  description: string
  mark: string
  visual: Visual
  /** Uploaded picture (absolute URL) or the storefront path of the built-in artwork. */
  image: string | null
  imageIsUploaded: boolean
  details: ProductDetails
  detailsPublished: boolean
  active: boolean
  createdAt: string
  updatedAt: string
}

/** Form values. Numbers stay strings until the API parses them. */
export type ProductInput = {
  name: string
  brand: string
  category: string
  duration: string
  price: string
  originalPrice: string
  rating: string
  reviews: string
  delivery: string
  badge: string
  stock: string
  description: string
  mark: string
  visual: Visual
  /** One entry per line. */
  details: Record<DetailKey, string>
  active: boolean
  detailsPublished: boolean
  removeImage?: boolean
}

export const DETAIL_FIELDS: { key: DetailKey; label: string; hint: string }[] = [
  { key: 'premiumFeatures', label: 'Premium features', hint: 'What the customer gets' },
  { key: 'activationMethod', label: 'Activation method', hint: 'How it is delivered and activated' },
  { key: 'activationRequirements', label: 'Activation requirements', hint: 'What the customer needs' },
  { key: 'importantNotes', label: 'Important notes', hint: 'Things the customer must know' },
]

export const ORDER_STATUSES = [
  'awaiting_payment',
  'pending_payment_verification',
  'payment_verified',
  'additional_information_required',
  'payment_rejected',
  'completed',
  'cancelled',
] as const

export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const STATUS_LABEL: Record<string, string> = {
  awaiting_payment: 'Awaiting payment',
  pending_payment_verification: 'Payment to verify',
  payment_verified: 'Payment verified',
  additional_information_required: 'More information needed',
  payment_rejected: 'Payment rejected',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export const statusLabel = (status: string) => STATUS_LABEL[status] ?? status.replaceAll('_', ' ')

type Tone = 'neutral' | 'warn' | 'ok' | 'info' | 'bad' | 'muted'

const STATUS_TONE: Record<string, Tone> = {
  awaiting_payment: 'neutral',
  pending_payment_verification: 'warn',
  payment_verified: 'ok',
  additional_information_required: 'info',
  payment_rejected: 'bad',
  completed: 'ok',
  cancelled: 'muted',
}

/** Visual tone of a status. */
export const statusTone = (status: string): Tone => STATUS_TONE[status] ?? 'neutral'

/** Statuses that close the pending payment proof and send the customer an email. */
export const EMAILING_STATUSES: Partial<Record<OrderStatus, string>> = {
  payment_verified: 'The customer gets a "payment received" email.',
  payment_rejected: 'The customer gets an email asking to contact support.',
  additional_information_required: 'The customer gets an email asking for more information.',
}

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  bank_transfer: 'Bank transfer',
  jazzcash: 'JazzCash',
  binance: 'Binance',
  easypaisa: 'Easypaisa',
}

export const PROOF_STATUS_LABEL: Record<string, string> = {
  pending: 'Proof to review',
  verified: 'Proof verified',
  rejected: 'Proof rejected',
  additional_information_required: 'More information needed',
}

export type PaymentInfo = {
  submissionId: string
  method: string
  status: string
  transactionReference: string
  amountTransferred: number
  settlementCurrency: string
  requiredAmount: number
} | null

export type OrderLine = {
  productId?: number
  productName: string
  plan?: string
  duration?: string
  quantity: number
  unitPrice?: number
  subtotal?: number
  total?: number
}

export type Order = {
  id: string
  orderReference: string
  customerName: string
  customerEmail: string
  customerPhone: string
  status: string
  currency: string
  subtotal: number
  discountAmount: number
  finalTotal: number
  lines: OrderLine[]
  createdAt: string
  updatedAt: string
  itemCount: number
  payment: PaymentInfo
}

export type OrdersResult = {
  ok: true
  orders: Order[]
  page: number
  perPage: number
  total: number
  counts: Record<string, number>
  statuses: OrderStatus[]
}

export type OrdersQuery = { status: string; q: string; page: number; perPage: number }
