import path from 'node:path'
import { Order } from '../models/Order.js'
import { PaymentSubmission } from '../models/PaymentSubmission.js'
import { PaymentAuditEvent } from '../models/PaymentAuditEvent.js'
import { Reseller } from '../models/Reseller.js'
import { ResellerBulkRequest } from '../models/ResellerBulkRequest.js'
import { Review } from '../models/Review.js'
import { PaymentSettings, withDefaults } from '../models/PaymentSettings.js'
import { plain } from '../lib/request.js'
import { HttpError, asyncHandler } from '../middleware/error.js'
import { sendOrderStatusEmail } from '../services/alerts.js'

const limitOf = (req) => Math.min(200, Math.max(1, Number(req.query.limit) || 50))
const idParam = (req) => {
  if (!/^[0-9a-fA-F]{24}$/.test(String(req.params.id))) throw new HttpError(400, 'Invalid id')
  return req.params.id
}

/** GET /api/admin/overview — dashboard counters. */
export const overview = asyncHandler(async (_req, res) => {
  const [orders, awaitingPayment, pendingPayments, resellers, pendingReviews, pendingBulk] =
    await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ status: 'awaiting_payment' }),
      PaymentSubmission.countDocuments({ status: 'pending' }),
      Reseller.countDocuments(),
      Review.countDocuments({ status: 'pending' }),
      ResellerBulkRequest.countDocuments({ status: 'requested' }),
    ])
  res.json({
    ok: true,
    counts: { orders, awaitingPayment, pendingPayments, resellers, pendingReviews, pendingBulk },
  })
})

/* ---------- orders ---------- */

/** GET /api/admin/orders?status=&limit= */
export const listOrders = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: String(req.query.status).slice(0, 40) } : {}
  const orders = await Order.find(filter)
    .sort({ createdAt: -1 })
    .limit(limitOf(req))
    .lean()
  res.json({ ok: true, orders: orders.map(plain) })
})

/** PATCH /api/admin/orders/:id { status } */
export const updateOrder = asyncHandler(async (req, res) => {
  const status = String(req.body?.status ?? '')
    .trim()
    .slice(0, 40)
  if (!status) throw new HttpError(400, 'Provide an order status')
  const order = await Order.findByIdAndUpdate(idParam(req), { status }, { new: true }).lean()
  if (!order) throw new HttpError(404, 'Order not found')
  res.json({ ok: true, order: plain(order) })
})

/* ---------- payment submissions ---------- */

/** GET /api/admin/payment-submissions?status=&limit= */
export const listPaymentSubmissions = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: String(req.query.status).slice(0, 40) } : {}
  const submissions = await PaymentSubmission.find(filter)
    .sort({ createdAt: -1 })
    .limit(limitOf(req))
    .lean()
  res.json({ ok: true, submissions: submissions.map(plain) })
})

const ORDER_STATUS_AFTER_REVIEW = {
  verified: 'payment_verified',
  rejected: 'payment_rejected',
  additional_information_required: 'additional_information_required',
}

/**
 * PATCH /api/admin/payment-submissions/:id { status, reviewReason }
 * verifying / rejecting a proof also updates the order and emails the customer.
 */
export const reviewPaymentSubmission = asyncHandler(async (req, res) => {
  const status = String(req.body?.status ?? '')
  if (!['pending', ...Object.keys(ORDER_STATUS_AFTER_REVIEW)].includes(status)) {
    throw new HttpError(400, 'Invalid submission status')
  }
  const submission = await PaymentSubmission.findById(idParam(req))
  if (!submission) throw new HttpError(404, 'Payment submission not found')
  submission.status = status
  if (req.body?.reviewReason !== undefined) {
    submission.reviewReason = String(req.body.reviewReason ?? '').slice(0, 1000)
  }
  await submission.save()

  const order = await Order.findOneAndUpdate(
    { orderReference: submission.orderReference },
    { status: ORDER_STATUS_AFTER_REVIEW[status] ?? 'awaiting_payment' },
    { new: true },
  ).lean()
  await PaymentAuditEvent.create({
    event: 'payment_reviewed',
    orderReference: submission.orderReference,
    details: { submissionId: String(submission._id), status, reviewReason: submission.reviewReason },
  })
  if (order && status !== 'pending') {
    sendOrderStatusEmail({ order: plain(order), submission: plain(submission) }).catch(() => {})
  }
  res.json({ ok: true, submission: plain(submission), order: order ? plain(order) : null })
})

/** GET /api/admin/payment-submissions/:id/proof — the uploaded screenshot. */
export const paymentProof = asyncHandler(async (req, res) => {
  const submission = await PaymentSubmission.findById(idParam(req)).select('proof').lean()
  if (!submission?.proof) throw new HttpError(404, 'Proof not found')
  // Cloudinary-stored proofs live at a public URL — send the admin there.
  if (submission.proof.provider === 'cloudinary' && submission.proof.path) {
    return res.redirect(submission.proof.path)
  }
  if (!submission.proof.path) throw new HttpError(404, 'Proof not found')
  res.setHeader('Content-Type', submission.proof.mimetype || 'application/octet-stream')
  res.sendFile(path.resolve(submission.proof.path))
})

/* ---------- resellers ---------- */

/** GET /api/admin/resellers?limit= */
export const listResellers = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { approvalStatus: String(req.query.status) } : {}
  const resellers = await Reseller.find(filter)
    .sort({ createdAt: -1 })
    .limit(limitOf(req))
    .lean()
  res.json({ ok: true, resellers: resellers.map(plain) })
})

/** PATCH /api/admin/resellers/:id { approvalStatus: "approved" | "suspended" } */
export const updateReseller = asyncHandler(async (req, res) => {
  const approvalStatus = String(req.body?.approvalStatus ?? '')
  if (!['approved', 'suspended'].includes(approvalStatus)) {
    throw new HttpError(400, 'approvalStatus must be "approved" or "suspended"')
  }
  const reseller = await Reseller.findByIdAndUpdate(idParam(req), { approvalStatus }, { new: true }).lean()
  if (!reseller) throw new HttpError(404, 'Reseller not found')
  res.json({ ok: true, reseller: plain(reseller) })
})

/* ---------- reseller bulk quotations ---------- */

/** GET /api/admin/bulk-requests?status=&limit= */
export const listBulkRequests = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: String(req.query.status) } : {}
  const requests = await ResellerBulkRequest.find(filter)
    .sort({ createdAt: -1 })
    .limit(limitOf(req))
    .lean()
  res.json({ ok: true, requests: requests.map(plain) })
})

/**
 * PATCH /api/admin/bulk-requests/:id { status, approvedDiscount?, finalTotal?, adminNotes? }
 * An approved request with a discount / total is applied automatically at checkout.
 */
export const reviewBulkRequest = asyncHandler(async (req, res) => {
  const status = String(req.body?.status ?? '')
  if (!['approved', 'rejected', 'requested'].includes(status)) {
    throw new HttpError(400, 'status must be "approved", "rejected" or "requested"')
  }
  const update = { status }
  if (req.body?.approvedDiscount !== undefined) {
    const discount = Number(req.body.approvedDiscount)
    if (!Number.isFinite(discount) || discount < 0 || discount > 100) {
      throw new HttpError(400, 'approvedDiscount must be between 0 and 100')
    }
    update.approvedDiscount = discount
  }
  if (req.body?.finalTotal !== undefined) {
    const total = Number(req.body.finalTotal)
    if (!Number.isFinite(total) || total < 0) throw new HttpError(400, 'finalTotal must be 0 or more')
    update.finalTotal = total
  }
  if (req.body?.adminNotes !== undefined) {
    update.adminNotes = String(req.body.adminNotes ?? '').slice(0, 2000)
  }
  const request = await ResellerBulkRequest.findByIdAndUpdate(idParam(req), update, { new: true }).lean()
  if (!request) throw new HttpError(404, 'Bulk request not found')
  res.json({ ok: true, request: plain(request) })
})

/* ---------- reviews ---------- */

/** GET /api/admin/reviews?status=&limit= */
export const listAllReviews = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: String(req.query.status) } : {}
  const reviews = await Review.find(filter).sort({ createdAt: -1 }).limit(limitOf(req)).lean()
  res.json({ ok: true, reviews: reviews.map(plain) })
})

/** PATCH /api/admin/reviews/:id { status: "approved" | "rejected" | "pending" } */
export const updateReview = asyncHandler(async (req, res) => {
  const status = String(req.body?.status ?? '')
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    throw new HttpError(400, 'status must be "pending", "approved" or "rejected"')
  }
  const review = await Review.findByIdAndUpdate(idParam(req), { status }, { new: true }).lean()
  if (!review) throw new HttpError(404, 'Review not found')
  res.json({ ok: true, review: plain(review) })
})

/* ---------- payment settings (singleton) ---------- */

const METHOD_FIELDS = {
  bank: {
    enabled: 'bool',
    bankName: 'str',
    accountHolderName: 'str',
    accountNumber: 'str',
    iban: 'str',
    instructions: 'str',
  },
  jazzcash: {
    enabled: 'bool',
    accountHolderName: 'str',
    receivingIdentifier: 'str',
    identifierLabel: 'str',
    instructions: 'str',
  },
  easypaisa: { enabled: 'bool', accountHolderName: 'str', receivingNumber: 'str', instructions: 'str' },
  binance: {
    enabled: 'bool',
    paymentType: 'str',
    binancePayId: 'str',
    cryptocurrency: 'str',
    network: 'str',
    walletAddress: 'str',
    memoTag: 'str',
    quoteValidityMinutes: 'num',
    instructions: 'str',
  },
}

/** Keeps only known fields with the right type. */
const sanitizeSettings = (body = {}) => {
  const out = {}
  for (const [method, fields] of Object.entries(METHOD_FIELDS)) {
    const source = body[method]
    if (!source || typeof source !== 'object') continue
    out[method] = {}
    for (const [key, type] of Object.entries(fields)) {
      if (source[key] === undefined) continue
      out[method][key] =
        type === 'bool' ? Boolean(source[key]) : type === 'num' ? Number(source[key]) : String(source[key]).slice(0, 1000)
    }
    if (out.binance && !['binance_pay', 'crypto_transfer'].includes(out.binance.paymentType)) {
      delete out.binance.paymentType
    }
  }
  return out
}

/** GET /api/admin/payment-settings */
export const getSettings = asyncHandler(async (_req, res) => {
  const doc = await PaymentSettings.findOne().lean()
  res.json({ ok: true, settings: withDefaults(doc) })
})

/** PUT /api/admin/payment-settings — partial update of the store's receiving details. */
export const updateSettings = asyncHandler(async (req, res) => {
  const update = sanitizeSettings(req.body)
  if (!Object.keys(update).length) throw new HttpError(400, 'No payment settings supplied')
  const doc = await PaymentSettings.findOneAndUpdate({}, update, {
    upsert: true,
    new: true,
    setDefaultsOnInsert: true,
  }).lean()
  res.json({ ok: true, settings: withDefaults(doc) })
})
