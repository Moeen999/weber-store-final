/* Mirrored from backend/src/config/db.js — do not edit here.
   Change the file in backend/src and run `npm run sync:admin-server` (in backend/). */

import mongoose from 'mongoose'
import { dbState } from '../middleware/error.js'
import { env } from './env.js'

const STARTUP_WAIT_MS = 5_000 // longest the HTTP server waits for the first attempt
const RETRY_MS = 10_000 // pause between two connection attempts
const CHECK_MS = 2_000 // how often the live connection state is re-read

let retryTimer = null
let watchTimer = null
let explained = false // the "what to do" hint is printed once per outage

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const summary = (error) => String(error?.message ?? error).split('\n')[0].slice(0, 240)

/** A plain-language hint for the two ways an unstable connection shows up here. */
function hintFor(error) {
  if (/ENOTFOUND|getaddrinfo|EAI_AGAIN/i.test(String(error?.message ?? ''))) {
    return 'The network could not look up the Atlas address (DNS). Check the internet connection; if this keeps happening, set the DNS on the router or PC to 1.1.1.1 or 8.8.8.8.'
  }
  return 'Check the internet connection (and any VPN), then allow the current public IP under Atlas → Network Access.'
}

/** Mirrors the connection state into `dbState.ready` and announces each change once. */
function mark(ready) {
  if (ready === dbState.ready) return
  dbState.ready = ready
  if (ready) {
    explained = false
    dbState.retrying = false
    console.log(`[db] MongoDB connected → ${mongoose.connection.host}/${mongoose.connection.name}`)
  } else {
    console.warn('[db] MongoDB is unreachable — DB-backed routes answer 503 until the connection is back.')
  }
}

/**
 * Re-reads the connection every few seconds. After a network drop the driver
 * reconnects on its own and reports a missed heartbeat as "disconnected"
 * without emitting an event, so polling is the reliable way to follow it.
 */
function watch() {
  if (watchTimer) return
  watchTimer = setInterval(() => mark(mongoose.connection.readyState === 1), CHECK_MS)
  watchTimer.unref?.()
}

/** One connection attempt. Resolves to whether the database is reachable — never rejects. */
async function attempt() {
  // A failed attempt leaves its client behind — close it before opening another.
  await mongoose.connection.client?.close(true).catch(() => {})
  try {
    // Give up an attempt after 10 s instead of the driver's 30 s — the retry loop makes that safe.
    await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10_000 })
    mark(true)
  } catch (error) {
    console.warn(`[db] Cannot reach MongoDB (${summary(error)})`)
    if (!explained) {
      explained = true
      console.warn(`[db] ${hintFor(error)}`)
      console.warn(
        '[db] The API keeps running and reconnects by itself as soon as Atlas answers — no restart needed.',
      )
    }
  }
  return dbState.ready
}

/** Keeps trying until Atlas answers. Attempts never overlap and stop once connected. */
function scheduleRetry() {
  if (retryTimer || dbState.ready || !env.mongoUri) return
  dbState.retrying = true
  console.warn(`[db] Trying again in ${RETRY_MS / 1000} s.`)
  retryTimer = setTimeout(async () => {
    retryTimer = null
    if (dbState.ready) return
    await attempt()
    scheduleRetry()
  }, RETRY_MS)
  retryTimer.unref?.()
}

/**
 * Connects to MongoDB without ever failing the start-up: a slow or unreachable
 * Atlas never stops the HTTP server, the API reconnects by itself once the
 * database answers, and routes that need the database answer 503 meanwhile.
 * Resolves to the connection state after at most `STARTUP_WAIT_MS`.
 */
export async function startDB() {
  dbState.configured = Boolean(env.mongoUri)
  if (!env.mongoUri) {
    console.warn(
      '[db] MONGODB_URI is not set — the API starts in degraded mode; DB-backed routes return 503.',
    )
    return false
  }
  mongoose.set('strictQuery', true)
  watch()
  const first = attempt()
  const connected = await Promise.race([first, sleep(STARTUP_WAIT_MS).then(() => dbState.ready)])
  // A slow first attempt settles later — start retrying as soon as it fails.
  first.then((ok) => {
    if (!ok) scheduleRetry()
  })
  return connected
}

export async function disconnectDB() {
  clearTimeout(retryTimer)
  clearInterval(watchTimer)
  retryTimer = null
  watchTimer = null
  dbState.ready = false
  dbState.retrying = false
  if (mongoose.connection.readyState === 0) return
  await mongoose.disconnect()
}
