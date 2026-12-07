import fs from 'node:fs'
import path from 'node:path'
import { createApp } from './app.js'
import { adminDist } from './config/paths.js'
import { disconnectDB, startDB } from './config/db.js'
import { emailConfigured, env } from './config/env.js'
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

const adminPortalLabel = () =>
  fs.existsSync(path.join(adminDist, 'index.html'))
    ? `http://localhost:${env.port}/admin`
    : 'npm run dev inside admin/ → http://localhost:3001'

async function start() {
  // Never fails: the API starts even when Atlas is unreachable and reconnects by itself.
  await startDB()
  // First start only: stores the built-in catalogue in the database.
  await ensureCatalogueSeeded().catch(() => {})

  if (env.isProd && (env.jwtSecret.includes('change-me') || env.adminSecret === 'dev-admin-secret')) {
    console.warn(
      '[startup] JWT_SECRET / ADMIN_SECRET are using development defaults — set real values in production.',
    )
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
    console.log(`  ai assistant      : ${env.openaiApiKey ? 'configured' : 'not configured'}`)
    console.log(`  payment proofs   : ${storageLabel(storage.mode)}`)
    console.log(`  admin portal     : ${adminPortalLabel()}`)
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
