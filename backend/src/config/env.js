import 'dotenv/config'

const num = (value, fallback) => (Number.isFinite(Number(value)) ? Number(value) : fallback)
const split = (value) =>
  (value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

export const env = {
  port: num(process.env.PORT, 5000),
  corsOrigins: split(process.env.CORS_ORIGIN || 'http://localhost:3000'),

  mongoUri: process.env.MONGODB_URI ?? '',

  // Sessions (reseller login). Must be a long random string in production.
  jwtSecret: process.env.JWT_SECRET || 'dev-insecure-session-secret-change-me',
  // Extra way into /api/admin/* for scripts and curl (send as header `x-admin-secret`).
  // The admin portal itself signs in with an admin account (see scripts/seed-admin.mjs).
  adminSecret: process.env.ADMIN_SECRET || 'dev-admin-secret',
  // Admin session cookie: "strict", or "none" when the portal is hosted on a
  // different site than the API (its origin then belongs in CORS_ORIGIN).
  adminCookieSameSite: process.env.ADMIN_COOKIE_SAMESITE === 'none' ? 'none' : 'strict',
  // Public URL of the Next.js storefront (password-reset links + AI page knowledge).
  siteUrl: (process.env.SITE_URL || 'http://localhost:3000').replace(/\/+$/, ''),

  // Email — sent over SMTP (e.g. Gmail with an app password).
  smtp: {
    host: process.env.SMTP_HOST ?? '',
    port: num(process.env.SMTP_PORT, 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER ?? '',
    pass: process.env.SMTP_PASS ?? '',
  },
  // "Weber Store <weberzstore@gmail.com>" — where every notification is sent from.
  mailFrom: process.env.MAIL_FROM ?? process.env.SMTP_USER ?? '',
  // Optional: where replies to store emails go (e.g. the WhatsApp/support inbox).
  mailReplyTo: process.env.MAIL_REPLY_TO ?? '',
  // The inbox that receives order / payment / reseller notifications.
  notifyEmail: process.env.NOTIFY_EMAIL ?? process.env.SMTP_USER ?? '',

  // Shared with the storefront: lets the API ask it to refresh its cached pages
  // after the admin changes a product.
  revalidateSecret: process.env.REVALIDATE_SECRET ?? '',

  // AI assistant. AI_PROVIDER is "gemini" or "openai"; when unset, a Gemini key wins.
  aiModel: (process.env.AI_MODEL ?? '').trim(),
  geminiApiKey: (process.env.GEMINI_API_KEY ?? '').trim(),
  openaiApiKey: (process.env.APP_OPENAI_API_KEY ?? '').trim(),

  // Telegram bot integration (admin alerts)
  telegram: {
    botToken: process.env.TELEGRAM_BOT_TOKEN ?? '',
    chatId: process.env.TELEGRAM_CHAT_ID ?? '',
  },

  // Cloudinary (optional) — payment proof screenshots. Either the single
  // CLOUDINARY_URL (cloudinary://key:secret@cloud) or the three separate keys.
  cloudinary: {
    url: process.env.CLOUDINARY_URL ?? '',
    cloudName: process.env.CLOUDINARY_CLOUD_NAME ?? '',
    apiKey: process.env.CLOUDINARY_API_KEY ?? '',
    apiSecret: process.env.CLOUDINARY_API_SECRET ?? '',
  },

  isProd: process.env.NODE_ENV === 'production',
}

export const emailConfigured = () =>
  Boolean(env.smtp.host && env.smtp.user && env.smtp.pass && env.mailFrom)
const AI_KEYS = { gemini: 'geminiApiKey', openai: 'openaiApiKey' }

/** The assistant's provider ("gemini" or "openai"), or null when no usable key is set. */
export const aiProvider = () => {
  const wanted = String(process.env.AI_PROVIDER ?? '').trim().toLowerCase()
  if (wanted) return env[AI_KEYS[wanted]] ? wanted : null
  if (env.geminiApiKey) return 'gemini'
  if (env.openaiApiKey) return 'openai'
  return null
}
export const aiConfigured = () => aiProvider() !== null
export const telegramConfigured = () =>
  Boolean(env.telegram.botToken && env.telegram.chatId)
