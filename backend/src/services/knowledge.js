import { env } from '../config/env.js'
import { getPaymentSettings } from '../models/PaymentSettings.js'
import {
  builtinCatalogueProducts,
  catalogueApplicationGroups,
  getProductDetails,
  pricing,
} from '../shared/index.js'
import { getCatalogue } from './catalogue.js'

const {
  RESELLER_DISCOUNT_MIN_QUANTITY,
  RESELLER_DISCOUNT_MAX_QUANTITY,
  RESELLER_DISCOUNT_PERCENTAGE,
  RESELLER_BULK_MIN_QUANTITY,
} = pricing

/** Storefront pages whose live text feeds the assistant (cached for 5 minutes). */
const LIVE_PAGE_PATHS = [
  '/',
  '/catalogue',
  '/services',
  '/our-story',
  '/about',
  '/customer-guide',
  '/process',
  '/development',
  '/reviews',
  '/privacy-policy',
  '/contact',
  '/reseller/apply',
]

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'what', 'how', 'can', 'you', 'are', 'this', 'that', 'have',
  'from', 'want', 'need', 'please', 'about', 'does', 'your', 'our', 'get', 'buy', 'there',
])

let pageCache = { expiresAt: 0, documents: [] }

const decodeHtml = (value) =>
  value
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#(?:0*39|x0*27);/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))

const pageText = (html) => {
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? html
  return decodeHtml(
    main
      .replace(/<(script|style|svg|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(?:p|li|h1|h2|h3|section|article|div)>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim()
    .slice(0, 6000)
}

async function livePageDocuments(origin) {
  if (pageCache.expiresAt > Date.now()) return pageCache.documents
  const documents = (
    await Promise.all(
      LIVE_PAGE_PATHS.map(async (path) => {
        try {
          const response = await fetch(`${origin}${path}`, {
            signal: AbortSignal.timeout(4000),
            headers: { 'x-weber-knowledge-request': '1' },
          })
          if (!response.ok) return null
          const content = pageText(await response.text())
          if (!content) return null
          return { id: `page:${path}`, title: `Current Weber Store page: ${path}`, path, content }
        } catch {
          return null
        }
      }),
    )
  ).filter(Boolean)
  pageCache = { expiresAt: Date.now() + 5 * 60_000, documents }
  return documents
}

const toSlug = (value) =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

/** Same grouping as the storefront: the products of one brand share an application page. */
const applicationId = (product) =>
  product.brand === 'Adobe'
    ? product.name.startsWith('Adobe Creative Cloud')
      ? 'adobe'
      : `adobe-${product.id}`
    : String(product.brand ?? product.name)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')

const productPath = (product, products) => {
  const id = applicationId(product)
  if (products.filter((entry) => applicationId(entry) === id).length < 2) return '/catalogue'
  const group = catalogueApplicationGroups.find((entry) => entry.id === id)
  return `/catalogue/${group?.slug ?? toSlug(product.brand ?? product.name)}`
}

const list = (label, values) =>
  values?.length ? `${label}: ${values.join(' | ')}.` : ''

const productDocument = (product, catalogue) => {
  const details = catalogue.details[product.id] ?? getProductDetails(product.id)
  return {
    id: `product:${product.id}`,
    title: product.name,
    path: productPath(product, catalogue.products),
    content: [
      `Verified catalogue product. Product ID ${product.id}. Exact name: ${product.name}.`,
      `Brand: ${product.brand ?? 'Not specified'}. Category: ${product.category}.`,
      `Current USD price: $${product.price}.`,
      `Current PKR display price at the store's USD-to-PKR display conversion: Rs. ${(product.price * 280).toLocaleString('en-US')}.`,
      product.originalPrice === undefined
        ? ''
        : `Previous comparison price shown by the store: $${product.originalPrice}.`,
      `Subscription duration: ${product.duration ?? product.tag}.`,
      `Delivery: ${product.delivery ?? 'No delivery window is published; contact support.'}.`,
      list('Published features', details?.premiumFeatures),
      list('Customer activation method', details?.activationMethod),
      list('Activation requirements', details?.activationRequirements),
      list('Important customer-safe notes', details?.importantNotes),
      `Relevant catalogue link: ${productPath(product, catalogue.products)}.`,
    ]
      .filter(Boolean)
      .join(' '),
  }
}

/** Store rules the assistant must not invent. */
const policyDocuments = (paymentMethods) => [
  {
    id: 'ordering-and-payment',
    title: 'Ordering and current payment process',
    path: '/customer-guide',
    content: [
      'Customers browse /catalogue, open the exact product variant, add it to the cart, review the quantity and price, and continue to checkout.',
      `Currently enabled payment method names: ${
        paymentMethods.length ? paymentMethods.join(', ') : 'shown securely during checkout'
      }.`,
      'Payment receiving details are displayed only for the customer’s current order after checkout. Never invent or disclose account numbers, wallet addresses, Binance IDs, or receiving numbers in chat.',
      'The customer follows the displayed instructions, submits the requested transaction reference and proof through the authorized payment flow, and waits for review.',
      'The assistant cannot confirm payment receipt or order status. Account-specific payment or order questions must go to general support. Never request passwords, OTPs, card PINs, banking passwords, or payment credentials.',
    ].join(' '),
  },
  {
    id: 'reseller-program',
    title: 'Verified reseller program rules',
    path: '/reseller/apply',
    content: [
      'Reseller signup is available at /reseller/apply and login is at /reseller/login.',
      'A reseller account becomes active immediately after successful signup. No manual approval and no OTP are required in the current registration flow.',
      `For an authenticated active reseller, ${RESELLER_DISCOUNT_MIN_QUANTITY}–${RESELLER_DISCOUNT_MAX_QUANTITY} units of the same exact eligible product and subscription variant receive an automatic ${RESELLER_DISCOUNT_PERCENTAGE}% discount.`,
      `One to ${RESELLER_DISCOUNT_MIN_QUANTITY - 1} units receive no reseller discount.`,
      `${RESELLER_BULK_MIN_QUANTITY} or more units require contacting Weber Store on WhatsApp for a custom bulk quotation; no automatic discount is promised.`,
      'Different products or variants cannot be combined to reach a threshold. The assistant cannot activate accounts, approve discounts, or modify orders.',
    ].join(' '),
  },
  {
    id: 'development-services',
    title: 'Verified Weber Store development services',
    path: '/development',
    content:
      'Weber Store offers Website Design & Development, E-Commerce Website Development, Custom Software Development, Mobile App Development, UI/UX Design including Figma interfaces, Web Application Development, Backend Development & API Integration, Database Design & Management, CRM & ERP Solutions, AI & Automation Solutions, WordPress & CMS Development, Shopify & Online Store Solutions, SEO & Website Performance, Cloud Hosting & Deployment, Software Testing & Quality Assurance, Website & Software Maintenance, Cybersecurity & Application Security, and Business Automation & Integrations. Development project pricing and timelines depend on requirements, features, integrations, and scope. Do not invent a price or timeline. Say: “Development project pricing depends on your requirements. Please contact our Development team for a personalized quotation.” Use development WhatsApp support for these enquiries.',
  },
  {
    id: 'reviews',
    title: 'Customer reviews process',
    path: '/reviews',
    content:
      'Customers can read approved reviews and submit a review at /reviews. A customer selects a 1–5 star rating and submits their name, email, category, product or service, title, review, optional order reference, and consent. Every submission is saved as pending and checked before publication. Approved reviews can display the customer name, rating, product or service, and review text; email and order reference are not public. Review-removal requests should be sent to general support. Never invent testimonials, review totals, or ratings.',
  },
  {
    id: 'privacy-and-terms',
    title: 'Privacy Policy and Terms summary',
    path: '/privacy-policy',
    content:
      'The published combined policy is at /privacy-policy. Refund, cancellation, and replacement eligibility depends on the applicable product terms, product type, delivery or activation status, review of the issue, and applicable consumer-protection requirements. There is no universal refund deadline or automatic no-refund rule. Customers should contact support with an order reference and relevant details. Customers may request access, correction, or deletion of personal information subject to legal and operational requirements. Never invent legal promises, refund eligibility, deadlines, warranties, or cancellation rights.',
  },
  {
    id: 'navigation',
    title: 'Verified website navigation',
    content:
      'Use these existing routes only: Catalogue /catalogue; reseller signup /reseller/apply; reseller login /reseller/login; Development /development; customer reviews /reviews; Our Story /our-story; About /about; Services /services; Customer Guide /customer-guide; Process /process; Contact /contact; Privacy Policy & Terms /privacy-policy; Track Order /track-order; Checkout /checkout. Product group links supplied in product context are also valid.',
  },
  {
    id: 'support-routing',
    title: 'Support boundaries and WhatsApp routing',
    content:
      'General product, order, subscription, payment, reseller, review, and store support uses WhatsApp +92 3098367805. Website development, mobile app, software, UI/UX, CRM/ERP, automation, hosting, maintenance, and other development enquiries use WhatsApp +92 3356886884. The assistant is an AI and must not claim to be a human. It cannot access or reveal account-specific orders, payment verification, private customer records, passwords, admin information, or credentials.',
  },
]

const tokens = (text) => String(text).toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []
const CORE_POLICIES = new Set(['ordering-and-payment', 'reseller-program', 'navigation', 'support-routing'])

/**
 * Picks the knowledge documents relevant to the conversation: store policies,
 * catalogue products and live storefront pages, ranked by query-term overlap.
 */
export async function retrieveWeberKnowledge({ query, origin }) {
  const [pages, settings, catalogue] = await Promise.all([
    livePageDocuments(origin).catch(() => []),
    getPaymentSettings().catch(() => null),
    getCatalogue().catch(() => ({ products: [...builtinCatalogueProducts], details: {} })),
  ])
  const enabledMethods = []
  if (settings?.bank?.enabled) enabledMethods.push('Bank Transfer')
  if (settings?.jazzcash?.enabled) enabledMethods.push('JazzCash')
  if (settings?.binance?.enabled) enabledMethods.push('Binance')
  if (settings?.easypaisa?.enabled) enabledMethods.push('Easypaisa')

  const policies = policyDocuments(enabledMethods)
  const documents = [
    ...policies,
    ...catalogue.products.map((product) => productDocument(product, catalogue)),
    ...pages,
  ]
  const queryTokens = [...new Set(tokens(query))].filter((token) => !STOP_WORDS.has(token))

  const scoreOf = (doc) => {
    const text = ` ${doc.content.toLowerCase()} `
    const title = doc.title.toLowerCase()
    let score = 0
    for (const token of queryTokens) {
      if (text.includes(token)) score += title.includes(token) ? 3 : 1
    }
    return score
  }
  const scored = documents.map((doc) => ({ doc, score: scoreOf(doc) }))
  const pick = (predicate, limit) =>
    scored
      .filter(({ doc, score }) => predicate(doc) && score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ doc }) => doc)

  const isPolicy = (doc) => !doc.id.startsWith('product:') && !doc.id.startsWith('page:')
  return [
    ...policies.filter((doc) => CORE_POLICIES.has(doc.id)),
    ...pick((doc) => isPolicy(doc) && !CORE_POLICIES.has(doc.id), 3),
    ...pick((doc) => doc.id.startsWith('product:'), 12),
    ...pick((doc) => doc.id.startsWith('page:'), 5),
  ]
}
