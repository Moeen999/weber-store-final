import { Reseller } from '../models/Reseller.js'
import { readSessionToken, verifySession } from '../lib/auth.js'
import { dbState, HttpError } from './error.js'
import { env } from '../config/env.js'

/** Attaches `req.reseller` when a valid session cookie is present; never blocks. */
export async function attachReseller(req, _res, next) {
  req.reseller = null
  const payload = verifySession(readSessionToken(req))
  if (payload?.sub && dbState.ready) {
    const reseller = await Reseller.findById(payload.sub).lean()
    if (reseller) req.reseller = { ...reseller, id: String(reseller._id) }
  }
  next()
}

export function requireReseller(req, _res, next) {
  if (!req.reseller) throw new HttpError(401, 'Authentication required')
  next()
}

/** Guards /api/admin/* — requires header `x-admin-secret`. */
export function requireAdmin(req, _res, next) {
  if (!env.adminSecret || req.get('x-admin-secret') !== env.adminSecret) {
    throw new HttpError(401, 'Valid x-admin-secret header required')
  }
  next()
}
