/* Mirrored from backend/src/lib/request.js — do not edit here.
   Change the file in backend/src and run `npm run sync:admin-server` (in backend/). */

import { timingSafeEqual } from 'node:crypto'

export const clientIp = (req) => {
  const forwarded = req.get('x-forwarded-for')?.split(',')[0]?.trim()
  return forwarded || req.get('x-real-ip') || req.ip || 'unknown'
}

export const clean = (value, max) =>
  typeof value === 'string' ? value.trim().slice(0, max) : ''

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const phonePattern = /^\+?[0-9][0-9\s()-]{7,22}$/

/** Constant-time comparison of a stored secret with a supplied value. */
export const tokensMatch = (stored, supplied) => {
  if (typeof stored !== 'string') return false
  const a = Buffer.from(stored)
  const b = Buffer.from(supplied)
  return a.length === b.length && timingSafeEqual(a, b)
}

/** Mongoose doc / lean object → plain JSON with a string `id` and no secrets. */
const SENSITIVE = ['passwordHash', 'resetTokenHash', 'resetTokenExpiresAt', 'accessToken', '__v']

export const plain = (doc) => {
  if (!doc) return doc
  const out = doc.toObject ? doc.toObject() : { ...doc }
  out.id = String(out._id)
  delete out._id
  for (const key of SENSITIVE) delete out[key]
  return out
}
