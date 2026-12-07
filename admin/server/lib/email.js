/* Mirrored from backend/src/lib/email.js — do not edit here.
   Change the file in backend/src and run `npm run sync:admin-server` (in backend/). */

import nodemailer from 'nodemailer'
import { env, emailConfigured } from '../config/env.js'

/**
 * Sends email over SMTP (Gmail with an app password, or any other SMTP account).
 * Degrades gracefully: when SMTP is not configured, it logs and skips.
 * Resolves to `{ sent, id?, reason? }` — it never throws.
 */

let transporter = null

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      // 465 = implicit TLS; 587 = STARTTLS, which `requireTLS` upgrades to.
      secure: env.smtp.secure,
      requireTLS: !env.smtp.secure,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
      pool: true,
      maxConnections: 3,
      maxMessages: 20,
      connectionTimeout: 15_000,
      greetingTimeout: 10_000,
      socketTimeout: 30_000,
    })
  }
  return transporter
}

/** Checks the SMTP login once at startup. Never throws. */
export async function verifyEmailTransport() {
  try {
    await getTransporter().verify()
    return true
  } catch (err) {
    console.error(`[email] SMTP login failed — check SMTP_HOST/USER/PASS: ${err?.message ?? err}`)
    return false
  }
}

export async function sendEmail({ to, subject, html, text, replyTo, attachments }) {
  if (!emailConfigured()) {
    console.warn('[email] SMTP is not configured — skipping:', subject)
    return { sent: false, reason: 'not_configured' }
  }
  if (!to) {
    console.warn('[email] no recipient — skipping:', subject)
    return { sent: false, reason: 'no_recipient' }
  }
  try {
    const info = await getTransporter().sendMail({
      from: env.mailFrom,
      to: Array.isArray(to) ? to.join(', ') : to,
      subject,
      ...(text ? { text } : {}),
      ...(html ? { html } : {}),
      ...(replyTo || env.mailReplyTo ? { replyTo: replyTo || env.mailReplyTo } : {}),
      ...(attachments?.length
        ? {
            attachments: attachments.map(({ filename, content, contentType }) => ({
              filename,
              content:
                typeof content === 'string'
                  ? /^[A-Za-z0-9+/=\r\n]+$/.test(content)
                    ? Buffer.from(content, 'base64')
                    : content
                  : content,
              ...(contentType ? { contentType } : {}),
            })),
          }
        : {}),
    })
    console.log('[email] sent:', subject)
    return { sent: true, id: info.messageId }
  } catch (err) {
    console.error('[email] SMTP failed:', err?.message ?? err)
    return { sent: false, reason: 'smtp_error', code: err?.code ?? 'delivery_failed' }
  }
}
