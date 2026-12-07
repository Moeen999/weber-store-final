/* Mirrored from backend/src/lib/telegram.js — do not edit here.
   Change the file in backend/src and run `npm run sync:admin-server` (in backend/). */

import { env, telegramConfigured } from '../config/env.js'

/**
 * Send a message to the store admin chat through the Telegram Bot API.
 * This is the bridge between the website backend and the Webershop Telegram
 * bot — alerts fire when orders, reseller applications or contact messages
 * come in. Degrades gracefully when TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID
 * are not set.
 */
export async function sendTelegramMessage(text) {
  if (!telegramConfigured()) {
    console.warn('[telegram] not configured — skipping alert')
    return
  }
  try {
    const res = await fetch(
      `https://api.telegram.org/bot${env.telegram.botToken}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: env.telegram.chatId,
          text,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
      },
    )
    if (!res.ok) {
      console.error('[telegram] failed:', res.status, await res.text())
    } else {
      console.log('[telegram] alert sent')
    }
  } catch (err) {
    console.error('[telegram] error:', err?.message ?? err)
  }
}
