import { randomInt } from 'node:crypto'
import { Order } from '../models/Order.js'
import { calculateOrder } from '../services/pricing.js'
import { notifyNewOrder } from '../services/alerts.js'
import { randomToken } from '../lib/auth.js'
import { clean, emailPattern, phonePattern, plain } from '../lib/request.js'
import { asyncHandler, isDatabaseOutage } from '../middleware/error.js'

/** POST /api/checkout/orders — creates an order from product ids (prices are computed server-side). */
export const createOrder = asyncHandler(async (req, res, next) => {
  const body = req.body ?? {}
  const productIds = Array.isArray(body.productIds) ? body.productIds : []
  const currency = body.currency === 'PKR' ? 'PKR' : 'USD'
  const customerName = clean(body.customerName, 100)
  const customerEmail = clean(body.customerEmail, 160).toLowerCase()
  const customerPhone = clean(body.customerPhone, 40)
  const errors = {}
  if (customerName.length < 2) errors.customerName = 'Enter your full name.'
  if (!emailPattern.test(customerEmail)) errors.customerEmail = 'Enter a valid email address.'
  if (!phonePattern.test(customerPhone)) errors.customerPhone = 'Enter a valid WhatsApp number.'
  if (!productIds.length) errors.cart = 'Your cart is empty.'
  if (Object.keys(errors).length) return res.status(400).json({ ok: false, errors })

  try {
    const totals = await calculateOrder({ productIds, currency, reseller: req.reseller })
    const orderReference = `WB-${Date.now().toString(36).toUpperCase()}-${randomInt(100, 1000)}`
    const accessToken = randomToken(32)
    const order = await Order.create({
      orderReference,
      accessToken,
      customerName,
      customerEmail,
      customerPhone,
      reseller: req.reseller?.id ?? null,
      ...totals,
      currency,
      status: 'awaiting_payment',
    })
    notifyNewOrder(plain(order))
    return res.json({
      ok: true,
      order: {
        orderReference,
        accessToken,
        customerName,
        customerEmail,
        customerPhone,
        lines: order.lines,
        currency,
        subtotal: order.subtotal,
        discountAmount: order.discountAmount,
        finalTotal: order.finalTotal,
      },
    })
  } catch (error) {
    // Atlas becoming unreachable mid-request is not a cart problem — the error handler answers 503.
    if (isDatabaseOutage(error)) return next(error)
    return res.status(400).json({
      ok: false,
      errors: { cart: error instanceof Error ? error.message : 'Unable to create order.' },
    })
  }
})

/** POST /api/orders/track — order lookup by order reference + customer email. */
export const trackOrder = asyncHandler(async (req, res) => {
  const body = req.body ?? {}
  const orderReference = String(body.orderReference ?? '')
    .trim()
    .slice(0, 80)
  const customerEmail = String(body.customerEmail ?? '')
    .trim()
    .toLowerCase()
    .slice(0, 160)
  if (!orderReference || !customerEmail) {
    return res
      .status(400)
      .json({ ok: false, message: 'Enter your order ID and email address.' })
  }
  const order = await Order.findOne({ orderReference, customerEmail }).lean()
  if (!order) {
    return res.status(404).json({ ok: false, message: 'No matching order was found.' })
  }
  return res.json({
    ok: true,
    order: {
      orderReference: order.orderReference,
      status: order.status,
      createdAt: order.createdAt,
      currency: order.currency,
      finalTotal: order.finalTotal,
      lines: (order.lines ?? []).map((line) => ({
        productName: line.productName,
        plan: line.plan,
        duration: line.duration,
        quantity: line.quantity,
      })),
    },
  })
})
