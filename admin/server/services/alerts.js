/* Mirrored from backend/src/services/alerts.js — do not edit here.
   Change the file in backend/src and run `npm run sync:admin-server` (in backend/). */

import { env } from '../config/env.js'
import { sendEmail } from '../lib/email.js'
import { sendTelegramMessage } from '../lib/telegram.js'

/* ---------- small formatting helpers ---------- */

const esc = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )

export const money = (amount, currency) =>
  currency === 'PKR'
    ? `Rs. ${Math.round(Number(amount ?? 0)).toLocaleString('en-US')}`
    : `$${Number(amount ?? 0).toFixed(2)}`

const page = (title, body) =>
  `<div style="font-family:Inter,system-ui,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #1f2937;border-radius:16px;background:#050609;color:#e5e7eb">
    <h2 style="margin:0 0 12px;font-size:18px;color:#fff">${title}</h2>${body}
    <p style="margin:24px 0 0;font-size:12px;color:#6b7280">Weber Store · It's a Game of Trust</p></div>`

const table = (rows) =>
  `<table style="border-collapse:collapse">${rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:4px 14px 4px 0;color:#9ca3af;font-size:13px">${label}</td><td style="padding:4px 0;font-size:13px">${value}</td></tr>`,
    )
    .join('')}</table>`

const lineList = (lines, currency) =>
  `<ul style="margin:8px 0 0;padding-left:18px;font-size:13px">${(lines ?? [])
    .map(
      (line) =>
        `<li>${esc(line.productName)}${line.duration ? ` · ${esc(line.duration)}` : ''} ×${line.quantity} — ${money(line.total, currency)}</li>`,
    )
    .join('')}</ul>`

const asText = (subject, rows, extra = '') =>
  `${subject}\n${rows.map(([label, value]) => `${label}: ${value}`).join('\n')}${extra ? `\n\n${extra}` : ''}`

/** Telegram HTML message: bold title + "Label: value" lines. */
const telegram = (title, rows) =>
  `<b>${title}</b>\n${rows.map(([label, value]) => `<b>${label}:</b> ${esc(value)}`).join('\n')}`

const fire = (promise) => promise.catch((err) => console.error('[alerts]', err?.message ?? err))

const toAdmin = (subject, html, text, attachments) =>
  sendEmail({ to: env.notifyEmail, subject, html, text, attachments })

const orderRows = (order) => [
  ['Order', order.orderReference],
  ['Customer', order.customerName],
  ['Email', order.customerEmail],
  ['WhatsApp', order.customerPhone],
  ['Total', `${money(order.finalTotal, order.currency)} ${order.currency}`],
  ['Status', order.status],
]

/* ---------- admin notifications (email + Telegram alert) ---------- */

export function notifyNewOrder(order) {
  fire(
    sendTelegramMessage(
      telegram('🛒 New order', orderRows(order)).concat(
        `\n${(order.lines ?? [])
          .map((line) => `• ${esc(line.productName)} ×${line.quantity}`)
          .join('\n')}`,
      ),
    ),
  )
}

/** Admin email with the payment screenshot attached. Awaited: returns the delivery result. */
export function sendPaymentSubmissionEmail({ order, submission, reseller, proof }) {
  const subject = `Payment proof — ${order.orderReference}`
  const rows = [
    ...orderRows(order),
    ['Method', submission.paymentMethod],
    [
      'Amount sent',
      `${money(submission.amountTransferred, submission.settlementCurrency)} ${submission.settlementCurrency}`,
    ],
    ['Required', money(submission.requiredAmount, submission.settlementCurrency)],
    ['Sender', submission.senderName],
    ['Sender ID', submission.senderIdentifier],
    ['Transaction ref', submission.transactionReference],
    ['Date', new Date(submission.paymentDate).toISOString().slice(0, 10)],
    [
      'Reseller',
      reseller
        ? `${reseller.resellerId} (${reseller.approvalStatus === 'suspended' ? 'Suspended' : 'Active'})`
        : '—',
    ],
    ['Notes', submission.notes || '—'],
  ]
  return toAdmin(
    subject,
    page(
      subject,
      `${table(rows)}${lineList(order.lines, order.currency)}<p style="font-size:13px;color:#9ca3af;margin:12px 0 0">The payment screenshot is attached to this email.</p>`,
    ),
    asText(subject, rows),
    proof
      ? [{ filename: proof.filename, content: proof.buffer, contentType: proof.mimetype }]
      : undefined,
  )
}

/** Tells the admins that someone signed in to the admin portal. Resolves once both messages are out. */
export function notifyAdminLogin({ adminName, adminEmail, ip, userAgent }) {
  const subject = `Admin sign-in — ${adminEmail}`
  const rows = [
    ['Admin', adminName || adminEmail],
    ['Email', adminEmail],
    ['Time', new Date().toISOString()],
    ['IP address', ip || '—'],
    ['Browser', userAgent || '—'],
  ]
  return Promise.allSettled([
    toAdmin(subject, page(subject, table(rows)), asText(subject, rows)),
    sendTelegramMessage(telegram('🔐 Admin sign-in', rows.slice(0, 3))),
  ])
}

export function notifyPaymentSubmitted({ order, submission }) {
  fire(
    sendTelegramMessage(
      telegram('💳 Payment proof submitted', [
        ['Order', order.orderReference],
        ['Method', submission.paymentMethod],
        [
          'Amount sent',
          `${money(submission.amountTransferred, submission.settlementCurrency)} ${submission.settlementCurrency}`,
        ],
        ['Required', money(submission.requiredAmount, submission.settlementCurrency)],
        ['Transaction ref', submission.transactionReference],
      ]),
    ),
  )
}

export function notifyNewReseller(reseller) {
  const subject = `New reseller registration — ${reseller.resellerId}`
  const rows = [
    ['Reseller ID', reseller.resellerId],
    ['Name', reseller.fullName],
    ['Business', reseller.businessName],
    ['Email', reseller.email],
    ['WhatsApp', reseller.whatsappNumber],
    ['Phone', reseller.phoneNumber],
    ['Country', reseller.country],
    ['Website', reseller.website || '—'],
    ['Business type', reseller.businessType || '—'],
    ['Monthly volume', reseller.expectedMonthlyVolume || '—'],
    ['Products', (reseller.productsInterested ?? []).join(', ') || '—'],
    ['Notes', reseller.additionalInformation || '—'],
  ]
  fire(toAdmin(subject, page(subject, table(rows)), asText(subject, rows)))
  fire(sendTelegramMessage(telegram('🤝 New reseller', rows.slice(0, 6))))
}

export function notifyResellerLogin(reseller) {
  const subject = `Reseller login — ${reseller.resellerId}`
  const rows = [
    ['Reseller ID', reseller.resellerId],
    ['Name', reseller.fullName],
    ['Email', reseller.email],
    ['Logged in', new Date().toISOString()],
  ]
  fire(toAdmin(subject, page(subject, table(rows)), asText(subject, rows)))
  fire(sendTelegramMessage(telegram('🔑 Reseller login', rows)))
}

export function notifyNewReview(review) {
  const subject = `New customer review — ${review.rating}★`
  const rows = [
    ['Name', review.customerName],
    ['Email', review.customerEmail],
    ['Category', review.category],
    ['Product / service', review.productOrService],
    ['Rating', `${review.rating} / 5`],
    ['Title', review.title],
    ['Order', review.orderReference || '—'],
  ]
  fire(
    toAdmin(
      subject,
      page(
        subject,
        `${table(rows)}<p style="font-size:13px;margin:12px 0 0;color:#d1d5db">${esc(review.review)}</p>`,
      ),
      asText(subject, rows, review.review),
    ),
  )
  fire(sendTelegramMessage(telegram('⭐ New review', rows.slice(0, 5))))
}

/* ---------- customer emails ---------- */

export const sendPasswordResetEmail = (to, resetUrl) =>
  sendEmail({
    to,
    subject: 'Reset Your Reseller Password — Weber Store',
    html: page(
      'Reset your reseller password',
      `<p style="font-size:14px;line-height:1.6;color:#d1d5db">Use the secure link below to reset your Weber Store reseller password. This link expires in one hour.</p>
       <p style="margin:16px 0 0"><a href="${resetUrl}" style="display:inline-block;background:#fff;color:#050609;font-weight:600;padding:10px 18px;border-radius:10px;text-decoration:none">Reset reseller password</a></p>`,
    ),
    text: `Reset your Weber Store reseller password (expires in one hour):\n${resetUrl}`,
  })

const customerUpdate = {
  verified: {
    subject: (order) => `Payment received — order ${order.orderReference}`,
    body: (order) =>
      `We've verified your payment for <b>${order.orderReference}</b>. Your subscription is now being activated and will be delivered to this email — usually within minutes.`,
  },
  rejected: {
    subject: (order) => `Action needed — order ${order.orderReference}`,
    body: (order, submission) =>
      `We couldn't verify the payment for <b>${order.orderReference}</b>.${submission.reviewReason ? ` Reason: ${esc(submission.reviewReason)}` : ''} Please contact us on WhatsApp so we can sort it out.`,
  },
  additional_information_required: {
    subject: (order) => `More information needed — order ${order.orderReference}`,
    body: (order, submission) =>
      `We need a bit more information to verify the payment for <b>${order.orderReference}</b>.${submission.reviewReason ? ` ${esc(submission.reviewReason)}` : ''} You can submit the details again from the payment page using your order link.`,
  },
}

/** Tells the customer when an admin verifies / rejects / asks about their payment. */
export const sendOrderStatusEmail = ({ order, submission }) => {
  const template = customerUpdate[submission.status]
  if (!template) return Promise.resolve({ sent: false, reason: 'no_notification_for_status' })
  const subject = template.subject(order)
  return sendEmail({
    to: order.customerEmail,
    subject,
    html: page(
      subject,
      `<p style="font-size:14px;line-height:1.6;color:#d1d5db">Hi ${esc(order.customerName)},</p>
       <p style="font-size:14px;line-height:1.6;color:#d1d5db">${template.body(order, submission)}</p>
       ${lineList(order.lines, order.currency)}`,
    ),
    text: `Hi ${order.customerName}, ${subject}. ${
      submission.status === 'verified'
        ? 'Your subscription is being activated and will be delivered shortly.'
        : submission.reviewReason || 'Please contact us on WhatsApp.'
    }`,
  })
}
