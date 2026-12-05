import { env, emailConfigured } from '../config/env.js'

/**
 * Send an email through the Resend REST API (no SDK dependency).
 * Degrades gracefully: when Resend is not configured, it logs and skips.
 * Resolves to `{ sent, id?, reason? }` — it never throws.
 */
export async function sendEmail({ to, subject, html, text, replyTo, attachments }) {  if (!emailConfigured()) {
    console.warn('[email] Resend is not configured — skipping:', subject)
    return { sent: false, reason: 'not_configured' }
  }
  if (!to) {
    console.warn('[email] no recipient — skipping:', subject)
    return { sent: false, reason: 'no_recipient' }
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.resendFrom,
        to: Array.isArray(to) ? to : [to],
        subject,
        ...(text ? { text } : {}),
        ...(html ? { html } : {}),
        ...(replyTo || env.resendReplyTo
          ? { reply_to: replyTo || env.resendReplyTo }
          : {}),
        ...(attachments?.length ? { attachments } : {}),
      }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      console.error('[email] Resend failed:', res.status, JSON.stringify(data))
      return { sent: false, reason: 'api_error', code: data.name ?? 'delivery_failed' }
    }
    console.log('[email] sent:', subject)
    return { sent: true, id: data.id }
  } catch (err) {
    console.error('[email] error:', err?.message ?? err)
    return { sent: false, reason: 'network_error', code: 'delivery_failed' }
  }
}
