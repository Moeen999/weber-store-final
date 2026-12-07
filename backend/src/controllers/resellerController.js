import { randomInt } from 'node:crypto'
import { Reseller } from '../models/Reseller.js'
import { Order } from '../models/Order.js'
import { ResellerOrder } from '../models/ResellerOrder.js'
import { ResellerBulkRequest } from '../models/ResellerBulkRequest.js'
import { env } from '../config/env.js'
import {
  clearSessionCookie,
  generateResellerId,
  hashPassword,
  randomToken,
  setSessionCookie,
  sha256,
  signSession,
  verifyPassword,
} from '../lib/auth.js'
import { clientIp, plain } from '../lib/request.js'
import { rateLimit } from '../lib/rateLimit.js'
import { asyncHandler, isDatabaseOutage } from '../middleware/error.js'
import { calculateOrder } from '../services/pricing.js'
import {
  notifyNewReseller,
  notifyResellerLogin,
  sendPasswordResetEmail,
} from '../services/alerts.js'
import { normalizeHttpUrl, pricing, validateRegistration } from '../shared/index.js'
import { getActiveProducts } from '../services/catalogue.js'

const { RESELLER_BULK_MIN_QUANTITY } = pricing

const checkRegistrationRateLimit = rateLimit({ windowMs: 15 * 60_000, max: 5 })
const LOGIN_NOTIFICATION_COOLDOWN_MS = 10 * 60_000

const establishSession = (res, reseller, remember) => {
  const { token, maxAge } = signSession(reseller, remember)
  setSessionCookie(res, token, maxAge)
}

/** POST /api/reseller/register — creates an active reseller account and signs it in. */
export const register = asyncHandler(async (req, res) => {
  try {
    const rate = checkRegistrationRateLimit(sha256(clientIp(req)))
    if (!rate.allowed) {
      res.set('Retry-After', String(rate.retryAfter))
      return res.status(429).json({
        ok: false,
        message: 'Too many registration attempts. Please try again shortly.',
      })
    }
    const result = validateRegistration(req.body ?? null)
    if (!result.valid) return res.status(400).json({ ok: false, errors: result.errors })

    const email = result.data.email.trim().toLowerCase()
    if (await Reseller.exists({ email })) {
      return res.status(409).json({
        ok: false,
        message: 'An account with this email already exists. Please log in.',
        errors: { email: 'An account with this email already exists. Please log in.' },
      })
    }

    const data = result.data
    const resellerId = await generateResellerId(Reseller)
    const reseller = await Reseller.create({
      email,
      passwordHash: await hashPassword(data.password),
      fullName: data.fullName.trim(),
      phoneNumber: data.phoneNumber.trim(),
      businessName: data.businessName.trim(),
      whatsappNumber: data.whatsappNumber.trim(),
      country: data.country.trim(),
      website: data.website || null,
      socialMediaLinks: data.socialMediaLinks.map((url) => ({ url })),
      businessType: data.businessType,
      expectedMonthlyVolume: data.expectedMonthlyVolume,
      productsInterested: data.productsInterested,
      additionalInformation: data.additionalInformation?.trim() || '',
      termsAccepted: true,
      resellerId,
      emailVerified: true,
      approvalStatus: 'approved',
      discountEligible: true,
    })
    establishSession(res, reseller, true)
    notifyNewReseller(plain(reseller))
    return res.json({
      ok: true,
      resellerId,
      accountStatus: 'active',
      sessionEstablished: true,
      adminNotificationQueued: true,
    })
  } catch (error) {
    console.error(
      '[reseller-registration]',
      error instanceof Error ? error.message : 'Unknown registration error',
    )
    return res
      .status(500)
      .json({ ok: false, message: 'Registration is temporarily unavailable. Please try again.' })
  }
})

/** POST /api/reseller/login */
export const login = asyncHandler(async (req, res) => {
  const body = req.body ?? {}
  const email = String(body.email ?? '')
    .trim()
    .toLowerCase()
    .slice(0, 160)
  if (!email || !body.password) {
    return res
      .status(400)
      .json({ ok: false, message: 'Email and password are required.' })
  }

  try {
    const reseller = await Reseller.findOne({ email }).select('+passwordHash')
    if (!reseller || !(await verifyPassword(body.password, reseller.passwordHash))) {
      throw new Error('invalid_credentials')
    }
    if (reseller.approvalStatus === 'suspended') {
      return res.status(403).json({
        ok: false,
        message: 'This reseller account is suspended. Contact Weber Store support.',
      })
    }
    establishSession(res, reseller, Boolean(body.remember))

    // Admin login alert, at most once per reseller every 10 minutes.
    const last = reseller.loginNotificationAt?.getTime() ?? 0
    const cooldownElapsed = Date.now() - last >= LOGIN_NOTIFICATION_COOLDOWN_MS
    const notified = Boolean(reseller.resellerId) && cooldownElapsed
    reseller.lastLoginAt = new Date()
    if (notified) reseller.loginNotificationAt = new Date()
    await reseller.save()
    if (notified) notifyResellerLogin(plain(reseller))

    return res.json({
      ok: true,
      accountStatus: 'active',
      resellerId: reseller.resellerId,
      adminNotificationQueued: notified,
    })
  } catch {
    return res
      .status(401)
      .json({ ok: false, message: 'Invalid email or password. Please try again.' })
  }
})

/** POST /api/reseller/logout */
export const logout = asyncHandler(async (_req, res) => {
  clearSessionCookie(res)
  return res.json({ ok: true })
})

const publicUser = (reseller) => ({
  id: reseller.id,
  fullName: reseller.fullName,
  businessName: reseller.businessName,
  email: reseller.email,
  whatsappNumber: reseller.whatsappNumber,
  country: reseller.country,
  website: reseller.website,
  resellerId: reseller.resellerId,
  accountStatus: 'active',
})

/** GET /api/reseller/me */
export const me = asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'private, no-store, max-age=0')
  if (!req.reseller) return res.status(401).json({ user: null })
  if (req.reseller.approvalStatus === 'suspended') {
    return res.status(403).json({ user: null, message: 'This reseller account is suspended.' })
  }
  return res.json({ user: publicUser(req.reseller) })
})

/** PATCH /api/reseller/me — update the reseller's profile details. */
export const updateMe = asyncHandler(async (req, res) => {
  if (!req.reseller) return res.status(401).json({ ok: false })
  const input = req.body ?? {}
  let website = ''
  try {
    website = normalizeHttpUrl(input.website)
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error instanceof Error ? error.message : 'Enter a valid website link.',
    })
  }
  const data = {
    fullName: String(input.fullName ?? '').trim(),
    businessName: String(input.businessName ?? '').trim(),
    whatsappNumber: String(input.whatsappNumber ?? '').trim(),
    country: String(input.country ?? '').trim(),
    website: website || null,
  }
  if (
    !data.fullName ||
    !data.businessName ||
    !data.country ||
    !/^\+?[0-9][0-9\s()-]{7,18}$/.test(data.whatsappNumber)
  ) {
    return res
      .status(400)
      .json({ ok: false, message: 'Enter valid profile details and WhatsApp number.' })
  }
  const updated = await Reseller.findByIdAndUpdate(req.reseller.id, data, { new: true })
  return res.json({
    ok: true,
    user: {
      fullName: updated.fullName,
      businessName: updated.businessName,
      whatsappNumber: updated.whatsappNumber,
      country: updated.country,
      website: updated.website,
    },
  })
})

/** GET /api/reseller/orders — dashboard + checkout orders of the signed-in reseller. */
export const listOrders = asyncHandler(async (req, res) => {
  if (!req.reseller) return res.status(401).json({ ok: false })
  const [legacyOrders, checkoutOrders] = await Promise.all([
    ResellerOrder.find({ reseller: req.reseller.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
    Order.find({ reseller: req.reseller.id }).sort({ createdAt: -1 }).limit(50).lean(),
  ])
  const currentOrders = checkoutOrders.map((order) => ({
    ...plain(order),
    orderStatus: order.status,
    retailTotal: order.subtotal,
    lines: (order.lines ?? []).map((line) => ({
      ...line,
      variant: line.duration ?? line.plan,
    })),
  }))
  const orders = [...legacyOrders.map(plain), ...currentOrders]
    .sort((first, second) => new Date(second.createdAt) - new Date(first.createdAt))
    .slice(0, 50)
  return res.json({ ok: true, orders })
})

/** POST /api/reseller/orders — places a dashboard order (WB-R-…) for the signed-in reseller. */
export const createResellerOrder = asyncHandler(async (req, res, next) => {
  if (!req.reseller || req.reseller.approvalStatus === 'suspended') {
    return res.status(403).json({ ok: false, message: 'Active reseller access is required.' })
  }
  const body = req.body ?? {}
  const productIds = Array.isArray(body.productIds) ? body.productIds : []
  const currency = body.currency === 'PKR' ? 'PKR' : 'USD'

  let totals
  try {
    totals = await calculateOrder({ productIds, currency, reseller: req.reseller })
  } catch (error) {
    if (isDatabaseOutage(error)) return next(error)
    return res.status(400).json({
      ok: false,
      message: error instanceof Error ? error.message : 'Unable to calculate your order.',
    })
  }
  const lines = totals.lines.map(({ plan, duration, ...line }) => ({
    ...line,
    variant: duration ?? plan,
  }))
  const orderReference = `WB-R-${Date.now().toString(36).toUpperCase()}-${randomInt(100, 1000)}`
  const order = await ResellerOrder.create({
    orderReference,
    reseller: req.reseller.id,
    lines,
    currency,
    retailTotal: totals.subtotal,
    discountAmount: totals.discountAmount,
    finalTotal: totals.finalTotal,
    orderStatus: 'pending',
  })
  return res.json({ ok: true, order: plain(order) })
})

/** POST /api/reseller/forgot-password — emails a 1-hour reset link (never reveals if the account exists). */
export const forgotPassword = asyncHandler(async (req, res) => {
  const email = String((req.body ?? {}).email ?? '')
    .trim()
    .toLowerCase()
    .slice(0, 160)
  if (!email) return res.status(400).json({ ok: false, message: 'Enter your email address.' })

  const reseller = await Reseller.findOne({ email }).select('+resetTokenHash +resetTokenExpiresAt')
  if (reseller) {
    const token = randomToken(32)
    reseller.resetTokenHash = sha256(token)
    reseller.resetTokenExpiresAt = new Date(Date.now() + 60 * 60 * 1000)
    await reseller.save()
    const resetUrl = `${env.siteUrl}/reseller/reset-password?token=${encodeURIComponent(token)}`
    const delivery = await sendPasswordResetEmail(email, resetUrl)
    if (!delivery.sent) {
      console.error('[reseller] password reset email failed:', delivery.reason, delivery.code ?? '')
    }
  }
  // Same answer whether or not the account exists or the email went out —
  // never reveal which email addresses are registered.
  return res.json({ ok: true, message: 'If an account exists, a reset link has been sent.' })
})

/** POST /api/reseller/reset-password */
export const resetPassword = asyncHandler(async (req, res) => {
  const body = req.body ?? {}
  if (
    !body.token ||
    !body.password ||
    !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(body.password)
  ) {
    return res.status(400).json({
      ok: false,
      message: 'Use at least 8 characters with uppercase, lowercase, and a number.',
    })
  }
  const reseller = await Reseller.findOne({
    resetTokenHash: sha256(String(body.token)),
    resetTokenExpiresAt: { $gt: new Date() },
  }).select('+passwordHash +resetTokenHash +resetTokenExpiresAt')
  if (!reseller) {
    return res
      .status(400)
      .json({ ok: false, message: 'This reset link is invalid or expired.' })
  }
  reseller.passwordHash = await hashPassword(body.password)
  reseller.resetTokenHash = null
  reseller.resetTokenExpiresAt = null
  await reseller.save()
  return res.json({ ok: true })
})

/** POST /api/reseller/bulk-request — asks for a custom quotation (21+ units). */
export const bulkRequest = asyncHandler(async (req, res) => {
  if (!req.reseller || req.reseller.approvalStatus === 'suspended') {
    return res.status(403).json({ ok: false })
  }
  const body = req.body ?? {}
  const product = (await getActiveProducts()).find((entry) => entry.id === body.productId)
  if (
    !product ||
    !Number.isInteger(body.quantity) ||
    Number(body.quantity) < RESELLER_BULK_MIN_QUANTITY
  ) {
    return res.status(400).json({ ok: false, message: 'A quantity above 20 is required.' })
  }
  const quantity = Number(body.quantity)
  const currency = body.currency === 'PKR' ? 'PKR' : 'USD'
  const unitPrice = currency === 'PKR' ? product.price * 280 : product.price
  const record = await ResellerBulkRequest.create({
    reseller: req.reseller.id,
    productId: product.id,
    productName: product.name,
    variant: product.duration ?? product.tag,
    quantity,
    currency,
    originalTotal: unitPrice * quantity,
    status: 'requested',
  })
  return res.json({ ok: true, id: String(record._id) })
})
