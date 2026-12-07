/* Mirrored from backend/src/lib/rateLimit.js — do not edit here.
   Change the file in backend/src and run `npm run sync:admin-server` (in backend/). */

const buckets = new Map()

/** Tiny in-memory fixed-window rate limiter: `check(key)` → { allowed, retryAfter }. */
export function rateLimit({ windowMs, max }) {
  return (key) => {
    const now = Date.now()
    if (buckets.size > 5000) {
      for (const [bucketKey, bucket] of buckets) {
        if (bucket.resetAt <= now) buckets.delete(bucketKey)
      }
    }
    const current = buckets.get(key)
    if (!current || current.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs })
      return { allowed: true, retryAfter: 0 }
    }
    if (current.count >= max) {
      return { allowed: false, retryAfter: Math.ceil((current.resetAt - now) / 1000) }
    }
    current.count += 1
    return { allowed: true, retryAfter: 0 }
  }
}
