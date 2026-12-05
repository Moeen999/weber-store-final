import mongoose from 'mongoose'
import { env } from './env.js'

/** Connects to MongoDB (Atlas). Resolves to false when no URI is configured. */
export async function connectDB() {
  if (!env.mongoUri) {
    console.warn(
      '[db] MONGODB_URI is not set — the API starts in degraded mode; DB-backed routes return 503.',
    )
    return false
  }
  mongoose.set('strictQuery', true)
  await mongoose.connect(env.mongoUri)
  console.log(`[db] MongoDB connected → ${mongoose.connection.host}/${mongoose.connection.name}`)
  return true
}

export async function disconnectDB() {
  if (mongoose.connection.readyState === 0) return
  await mongoose.disconnect()
}
