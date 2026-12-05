import multer from 'multer'
import QRCode from 'qrcode'
import { Order } from '../models/Order.js'
import { PaymentSubmission } from '../models/PaymentSubmission.js'
import { PaymentAuditEvent } from '../models/PaymentAuditEvent.js'
import { getPaymentSettings } from '../models/PaymentSettings.js'
import { clean, plain, tokensMatch } from '../lib/request.js'
import { asyncHandler } from '../middleware/error.js'
import { notifyPaymentSubmitted, sendPaymentSubmissionEmail } from '../services/alerts.js'
import { ProofStorageError, storeProof } from '../services/storage.js'

const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
const allowedMethods = new Set(['bank_transfer', 'jazzcash', 'binance', 'easypaisa'])
const MAX_PROOF_BYTES = 5 * 1024 * 1024

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PROOF_BYTES, files: 1 },
})

/** Accepts the multipart `proof` screenshot. Rejected uploads surface as `req.proofTooLarge`. */
export const uploadProof = (req, _res, next) =>
  upload.single('proof')(req, _res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') req.proofTooLarge = true
      return next()
    }
    next(err)
  })

/** An order the customer may pay, found by reference + secret access token. */
const findAccessibleOrder = async (orderReference, accessToken) => {
  const order = await Order.findOne({ orderReference }).select('+accessToken').lean()
  return order && tokensMatch(order.accessToken, accessToken) ? order : null
}

/** Receiving details live under bank / jazzcash / binance / easypaisa — methods use their own ids. */
const SETTINGS_KEY = {
  bank_transfer: 'bank',
  jazzcash: 'jazzcash',
  binance: 'binance',
  easypaisa: 'easypaisa',
}

/** A method is offered only when the admin has entered its complete receiving details. */
const methodComplete = (settings, method) => {
  const s = settings[SETTINGS_KEY[method]]
  if (!s?.enabled) return false
  if (method === 'bank_transfer') return Boolean(s.bankName && (s.accountNumber || s.iban))
  if (method === 'jazzcash') return Boolean(s.receivingIdentifier)
  if (method === 'easypaisa') return Boolean(s.receivingNumber)
  return s.paymentType === 'binance_pay'
    ? Boolean(s.binancePayId)
    : Boolean(s.cryptocurrency && s.network && s.walletAddress)
}

const binanceAmount = (order) =>
  Math.round((order.currency === 'USD' ? order.finalTotal : order.finalTotal / 280) * 1e6) / 1e6
const pkrAmount = (order) =>
  Math.round(order.currency === 'PKR' ? order.finalTotal : order.finalTotal * 280)

/** GET /api/payment/options?order=…&token=… — order summary + the payment methods enabled for it. */
export const getOptions = asyncHandler(async (req, res) => {
  try {
    const orderReference = String(req.query.order ?? '').slice(0, 80)
    const accessToken = String(req.query.token ?? '').slice(0, 128)
    if (!orderReference || !accessToken) {
      return res.status(400).json({ ok: false, message: 'Order access is required.' })
    }
    const order = await findAccessibleOrder(orderReference, accessToken)
    if (!order) return res.status(404).json({ ok: false, message: 'Order not found.' })
    const settings = await getPaymentSettings()

    const methods = []
    const { bank, jazzcash, binance, easypaisa } = settings
    if (methodComplete(settings, 'bank_transfer')) {
      methods.push({
        id: 'bank_transfer',
        title: 'Bank Transfer',
        subtitle: 'Pay securely using your banking application or bank transfer service.',
        settlementCurrency: 'PKR',
        requiredAmount: pkrAmount(order),
        details: {
          bankName: bank.bankName,
          accountHolderName: bank.accountHolderName || null,
          accountNumber: bank.accountNumber || null,
          iban: bank.iban || null,
        },
        instructions: bank.instructions,
      })
    }
    if (methodComplete(settings, 'jazzcash')) {
      methods.push({
        id: 'jazzcash',
        title: 'JazzCash',
        subtitle: 'Pay through JazzCash using our official receiving details.',
        settlementCurrency: 'PKR',
        requiredAmount: pkrAmount(order),
        details: {
          accountHolderName: jazzcash.accountHolderName || null,
          receivingIdentifier: jazzcash.receivingIdentifier,
          identifierLabel: jazzcash.identifierLabel || 'JazzCash receiving number',
        },
        instructions: jazzcash.instructions,
      })
    }
    if (methodComplete(settings, 'binance')) {
      const quoteCreatedAt = new Date()
      const quoteExpiresAt = new Date(
        quoteCreatedAt.getTime() + Number(binance.quoteValidityMinutes || 15) * 60_000,
      )
      methods.push({
        id: 'binance',
        title: 'Binance',
        subtitle: 'Pay using the supported Binance payment method configured by Weber Store.',
        settlementCurrency: binance.cryptocurrency || 'USDT',
        requiredAmount: binanceAmount(order),
        quoteCreatedAt: quoteCreatedAt.toISOString(),
        quoteExpiresAt: quoteExpiresAt.toISOString(),
        details: {
          paymentType: binance.paymentType,
          binancePayId: binance.binancePayId || null,
          cryptocurrency: binance.cryptocurrency || null,
          network: binance.network || null,
          walletAddress: binance.walletAddress || null,
          memoTag: binance.memoTag || null,
          qrCode:
            binance.paymentType === 'crypto_transfer' && binance.walletAddress
              ? await QRCode.toDataURL(binance.walletAddress, {
                  width: 240,
                  margin: 1,
                  color: { dark: '#171717', light: '#ffffff' },
                })
              : null,
        },
        instructions: binance.instructions,
      })
    }
    if (methodComplete(settings, 'easypaisa')) {
      methods.push({
        id: 'easypaisa',
        title: 'Easypaisa',
        subtitle: 'Pay using the configured Weber Store Easypaisa account.',
        settlementCurrency: 'PKR',
        requiredAmount: pkrAmount(order),
        details: {
          accountHolderName: easypaisa.accountHolderName || null,
          receivingIdentifier: easypaisa.receivingNumber,
          identifierLabel: 'Easypaisa receiving number',
        },
        instructions: easypaisa.instructions,
      })
    }

    return res.json({
      ok: true,
      order: {
        orderReference: order.orderReference,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        customerPhone: order.customerPhone,
        lines: order.lines,
        currency: order.currency,
        subtotal: order.subtotal,
        discountAmount: order.discountAmount,
        finalTotal: order.finalTotal,
        status: order.status,
        createdAt: order.createdAt,
      },
      methods,
    })
  } catch (error) {
    console.error('[payment-options]', error instanceof Error ? error.message : error)
    return res.status(500).json({
      ok: false,
      message: 'We could not load the payment methods right now. Your order is safe — please try again.',
    })
  }
})

/** POST /api/payment/submit (multipart) — customer sends the transaction reference + proof screenshot. */
export const submitPayment = [
  uploadProof,
  asyncHandler(async (req, res) => {
    const form = req.body ?? {}
    const orderReference = clean(form.orderReference, 80)
    const accessToken = clean(form.accessToken, 128)
    const paymentMethod = clean(form.paymentMethod, 40)
    const senderName = clean(form.senderName, 100)
    const senderIdentifier = clean(form.senderIdentifier, 120)
    const transactionReference = clean(form.transactionReference, 160)
    const paymentDate = clean(form.paymentDate, 30)
    const notes = clean(form.notes, 2000)
    const transferredRaw = Number(form.amountTransferred)
    const proof = req.file

    const errors = {}
    if (!allowedMethods.has(paymentMethod)) {
      errors.paymentMethod = 'Select an available payment method.'
    }
    if (senderName.length < 2) errors.senderName = 'Enter the sender account holder name.'
    if (senderIdentifier.length < 3) errors.senderIdentifier = 'Enter the requested sender identifier.'
    if (transactionReference.length < 3) {
      errors.transactionReference = 'Enter the transaction reference.'
    }
    if (!Number.isFinite(transferredRaw) || transferredRaw <= 0) {
      errors.amountTransferred = 'Enter the amount transferred.'
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(paymentDate)) errors.paymentDate = 'Select the payment date.'
    if (req.proofTooLarge) errors.proof = 'The screenshot must be 5 MB or smaller.'
    else if (!proof || !proof.size) errors.proof = 'Upload your payment screenshot.'
    else if (!allowedTypes.has(proof.mimetype)) errors.proof = 'Upload a JPG, PNG, or WebP image.'
    if (Object.keys(errors).length) return res.status(400).json({ ok: false, errors })

    const order = await findAccessibleOrder(orderReference, accessToken)
    if (!order) return res.status(404).json({ ok: false, message: 'Order not found.' })
    if (order.status !== 'awaiting_payment' && order.status !== 'additional_information_required') {
      return res
        .status(409)
        .json({ ok: false, message: 'A payment submission already exists for this order.' })
    }
    // One submission per order — unless the admin asked for additional information.
    const previous = await PaymentSubmission.find({ order: order._id }).select('status').lean()
    if (previous.some((entry) => entry.status !== 'additional_information_required')) {
      return res
        .status(409)
        .json({ ok: false, message: 'A payment submission already exists for this order.' })
    }

    const settings = await getPaymentSettings()
    if (!methodComplete(settings, paymentMethod)) {
      return res.status(400).json({ ok: false, message: 'This payment method is unavailable.' })
    }
    const methodSettings = settings[SETTINGS_KEY[paymentMethod]]

    const settlementCurrency =
      paymentMethod === 'binance' ? methodSettings.cryptocurrency || 'USDT' : 'PKR'
    const requiredAmount =
      paymentMethod === 'binance' ? binanceAmount(order) : pkrAmount(order)
    const quoteCreatedAt = paymentMethod === 'binance' ? new Date() : null
    const quoteExpiresAt = quoteCreatedAt
      ? new Date(quoteCreatedAt.getTime() + Number(methodSettings.quoteValidityMinutes || 15) * 60_000)
      : null

    const safeName = proof.originalname.replace(/[^a-zA-Z0-9._-]/g, '-').slice(-120)
    const filename = `${orderReference}-${Date.now()}-${safeName}`
    let storedProof
    try {
      storedProof = await storeProof({
        buffer: proof.buffer,
        mimetype: proof.mimetype,
        filename,
        orderReference,
      })
    } catch (error) {
      // Nothing is saved and the order is untouched, so the customer can simply retry.
      console.error('[payment] proof was not stored:', error.message)
      return res.status(error instanceof ProofStorageError ? error.status : 502).json({
        ok: false,
        message: 'We could not save your payment screenshot, so nothing was submitted yet. Please try again.',
      })
    }

    const submission = await PaymentSubmission.create({
      orderReference,
      order: order._id,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      customerPhone: order.customerPhone,
      senderName,
      senderIdentifier,
      transactionReference,
      paymentMethod,
      requiredAmount,
      amountTransferred: transferredRaw,
      settlementCurrency,
      quoteCreatedAt: quoteCreatedAt?.toISOString() ?? null,
      quoteExpiresAt: quoteExpiresAt?.toISOString() ?? null,
      paymentDate: new Date(`${paymentDate}T12:00:00.000Z`),
      notes: notes || '',
      proof: storedProof,
      status: 'pending',
    })
    order.status = 'pending_payment_verification'
    await Order.updateOne({ _id: order._id }, { status: order.status })
    await PaymentAuditEvent.create({
      event: 'payment_submitted',
      orderReference,
      details: { paymentMethod, transactionReference, submissionId: String(submission._id) },
    })

    // Email the proof to the admin (awaited so the response can report delivery).
    let emailStatus = 'failed'
    let providerMessageId
    let emailErrorCode
    try {
      const orderResellerId = order.reseller ? String(order.reseller) : null
      const current = req.reseller
      const emailReseller =
        current?.resellerId && String(current.id) === orderResellerId
          ? {
              resellerId: current.resellerId,
              approvalStatus: current.approvalStatus,
            }
          : null
      const delivery = await sendPaymentSubmissionEmail({
        order: plain(order),
        submission: plain(submission),
        reseller: emailReseller,
        proof: { filename, buffer: proof.buffer },
      })
      if (delivery.sent) {
        emailStatus = 'accepted'
        providerMessageId = delivery.id
      } else {
        emailErrorCode = delivery.code ?? 'delivery_failed'
      }
    } catch {
      emailErrorCode = 'delivery_failed'
    }
    submission.emailDelivery = {
      status: emailStatus,
      providerMessageId: providerMessageId ?? null,
      attemptedAt: new Date(),
      errorCode: emailErrorCode ?? null,
    }
    await submission.save()
    notifyPaymentSubmitted({ order: plain(order), submission: plain(submission) })

    return res.json({
      ok: true,
      order: {
        orderReference,
        customerName: order.customerName,
        lines: order.lines,
        currency: order.currency,
        finalTotal: order.finalTotal,
        paymentMethod,
        submissionDate: submission.createdAt,
        status: 'pending_payment_verification',
        emailNotification: emailStatus,
      },
    })
  }),
]
