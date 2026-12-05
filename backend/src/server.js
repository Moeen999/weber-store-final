import { createApp } from './app.js'
import { env } from './config/env.js'
import { disconnectDB, startDB } from './config/db.js'
import { dbState } from './middleware/error.js'
import { storageStatus } from './services/storage.js'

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
    console.log(`  email (Resend)    : ${env.resendApiKey ? 'configured' : 'not configured'}`)
    console.log(`  ai assistant      : ${env.openaiApiKey ? 'configured' : 'not configured'}`)
    console.log(`  payment proofs    : ${storageLabel(storage.mode)}`)
  })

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
