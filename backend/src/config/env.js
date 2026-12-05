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
  // Protects the /api/admin/* endpoints (send as header `x-admin-secret`).
  adminSecret: process.env.ADMIN_SECRET || 'dev-admin-secret',
  // Public URL of the Next.js storefront (password-reset links + AI page knowledge).
  siteUrl: (process.env.SITE_URL || 'http://localhost:3000').replace(/\/+$/, ''),

  // Email (Resend)
  resendApiKey: process.env.RESEND_APIKEY ?? '',
  resendFrom: process.env.RESEND_FROM_EMAIL ?? '',
  // Optional: where replies to store emails go (e.g. the WhatsApp/support inbox).
  resendReplyTo: process.env.RESEND_REPLY_TO ?? '',
  notifyEmail: process.env.NOTIFY_EMAIL ?? process.env.RESEND_FROM_EMAIL ?? '',

  // AI assistant
  openaiApiKey: process.env.APP_OPENAI_API_KEY ?? '',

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

export const emailConfigured = () => Boolean(env.resendApiKey && env.resendFrom)
export const aiConfigured = () => Boolean(env.openaiApiKey)
export const telegramConfigured = () =>
  Boolean(env.telegram.botToken && env.telegram.chatId)
