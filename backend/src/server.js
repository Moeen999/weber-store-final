import fs from 'node:fs'
import { createApp } from './app.js'
import { env } from './config/env.js'
import { connectDB, disconnectDB } from './config/db.js'
import { uploadDir } from './config/paths.js'
import { dbState } from './middleware/error.js'

async function start() {
  fs.mkdirSync(uploadDir, { recursive: true })
  dbState.ready = await connectDB()

  if (env.isProd && (env.jwtSecret.includes('change-me') || env.adminSecret === 'dev-admin-secret')) {
    console.warn(
      '[startup] JWT_SECRET / ADMIN_SECRET are using development defaults — set real values in production.',
    )
  }

  const app = createApp()
  const server = app.listen(env.port, () => {
    console.log(`Weber Store API listening on http://localhost:${env.port}`)
    console.log(`  storefront origin : ${env.corsOrigins.join(', ')}`)
    console.log(`  mongodb           : ${dbState.ready ? 'connected' : 'NOT configured'}`)
    console.log(`  email (Resend)    : ${env.resendApiKey ? 'configured' : 'not configured'}`)
    console.log(`  ai assistant      : ${env.openaiApiKey ? 'configured' : 'not configured'}`)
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
