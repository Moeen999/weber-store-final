import fs from 'node:fs'
import { createAdminApp } from './app.js'
import { env } from './config/env.js'
import { disconnectDB, startDB } from './config/db.js'
import { dbState } from './middleware/error.js'
import { storageStatus } from './services/storage.js'
import { verifyEmailTransport } from './lib/email.js'
import { emailConfigured } from './config/env.js'

const dbLabel = () =>
  !dbState.configured
    ? 'NOT configured'
    : dbState.ready
      ? 'connected'
      : dbState.retrying
        ? 'unreachable — retrying by itself until Atlas answers'
        : 'connecting…'

async function start() {
  await startDB()

  if (env.jwtSecret === 'dev-insecure-session-secret-change-me') {
    console.warn('[startup] JWT_SECRET is not set — admin sessions are not safe. Set it in admin/.env.')
  }
  const storage = storageStatus()
  if (storage.mode !== 'cloudinary') {
    console.warn(
      storage.mode === 'misconfigured'
        ? `[startup] ${storage.problem} — product pictures cannot be uploaded until it is fixed.`
        : '[startup] Cloudinary keys are not set — product pictures cannot be uploaded.',
    )
  }

  const app = createAdminApp()
  const server = app.listen(env.port, () => {
    console.log(`Weber admin API listening on http://localhost:${env.port}`)
    console.log(`  mongodb           : ${dbLabel()}`)
    console.log(`  email (SMTP)      : ${emailConfigured() ? 'configured' : 'not configured'}`)
    console.log(`  product pictures  : ${storage.mode === 'cloudinary' ? 'Cloudinary' : 'not configured'}`)
    if (fs.existsSync('dist/index.html')) {
      console.log(`  admin portal      : http://localhost:${env.port}`)
    }
  })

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
  console.error('Failed to start admin server:', err)
  process.exit(1)
})
