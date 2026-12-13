import { createApp } from './app.js'
import { disconnectDB, startDB } from './config/db.js'
import { aiProvider, emailConfigured, env } from './config/env.js'
import { dbState } from './middleware/error.js'
import { ensureCatalogueSeeded } from './services/catalogue.js'
import { storageStatus } from './services/storage.js'
import { verifyEmailTransport } from './lib/email.js'

const dbLabel = () =>
  !dbState.configured
    ? 'NOT configured'
    : dbState.ready
      ? 'connected'
      : dbState.retrying
        ? 'unreachable — retrying by itself until Atlas answers'
        : 'connecting…'

const storageLabel = (mode) =>
  mode === 'cloudinary'
    ? 'Cloudinary'
    : mode === 'local'
      ? 'backend/uploads (Cloudinary keys not set)'
      : 'MISCONFIGURED — see the warning above'

async function start() {
  // Never fails: the API starts even when Atlas is unreachable and reconnects by itself.
  await startDB()
  // First start only: stores the built-in catalogue in the database.
  await ensureCatalogueSeeded().catch(() => {})

  if (env.isProd && env.jwtSecret.includes('change-me')) {
    console.warn('[startup] JWT_SECRET is using the development default — set a real value in production.')
  }

  const storage = storageStatus()
  if (storage.mode === 'misconfigured') {
    console.warn(`[startup] ${storage.problem} — payment submissions are rejected until it is fixed.`)
  }

  const app = createApp()
  const server = app.listen(env.port, () => {
    console.log(`Weber Store API listening on http://localhost:${env.port}`)
    console.log(`  storefront origin : ${env.corsOrigins.join(', ')}`)
    console.log(`  mongodb           : ${dbLabel()}`)
    console.log(`  email (SMTP)      : ${emailConfigured() ? 'configured' : 'not configured'}`)
    console.log(
      `  ai assistant      : ${aiProvider() ? `${aiProvider()} (key set)` : 'not configured — add GEMINI_API_KEY to .env'}`,
    )
    console.log(`  payment proofs    : ${storageLabel(storage.mode)}`)
  })

  // Logs in to the SMTP account once, so a wrong app password shows up at start-up.
  if (emailConfigured()) {
    verifyEmailTransport().then((ok) => {
      if (ok) console.log(`  email (SMTP)      : connected — notifications go to ${env.notifyEmail}`)
    })
  }

  const shutdown = (signal) => {
    console.log(`\n${signal} received, shutting down…`)
    server.close(async () => {
      await disconnectDB()
      process.exit(0)
    })
  }
  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

start().catch((err) => {
  console.error('Failed to start server:', err)
  process.exit(1)
})
