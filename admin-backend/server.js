import { createAdminApp } from './server/app.js'
import { disconnectDB, startDB } from './server/config/db.js'
import { emailConfigured, env } from './server/config/env.js'
import { dbState } from './server/middleware/error.js'
import { verifyEmailTransport } from './server/lib/email.js'
import { storageStatus } from './server/services/storage.js'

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
    console.warn('[startup] JWT_SECRET is not set — admin sessions are not safe. Set it in admin-backend/.env.')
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
    console.log(`  portal origins    : ${env.corsOrigins.join(', ')}`)
    console.log(`  mongodb           : ${dbLabel()}`)
    console.log(`  email (SMTP)      : ${emailConfigured() ? 'configured' : 'not configured'}`)
    console.log(`  product pictures  : ${storage.mode === 'cloudinary' ? 'Cloudinary' : 'not configured'}`)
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
