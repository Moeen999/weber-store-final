import { Admin } from '../models/Admin.js'
import { Reseller } from '../models/Reseller.js'
import { readAdminToken, readSessionToken, verifySession } from '../lib/auth.js'
import { dbState, HttpError } from './error.js'
import { env } from '../config/env.js'

/** Attaches `req.reseller` when a valid session cookie is present; never blocks. */
export async function attachReseller(req, _res, next) {
  req.reseller = null
  const payload = verifySession(readSessionToken(req))
  if (payload?.sub && !payload.scope && dbState.ready) {
    const reseller = await Reseller.findById(payload.sub).lean()
    if (reseller) req.reseller = { ...reseller, id: String(reseller._id) }
  }
  next()
}

export function requireReseller(req, _res, next) {
  if (!req.reseller) throw new HttpError(401, 'Authentication required')
  next()
}

/** Attaches `req.admin` when a valid admin portal session cookie is present; never blocks. */
export async function attachAdmin(req, _res, next) {
  req.admin = null
  const payload = verifySession(readAdminToken(req))
  if (payload?.scope === 'admin' && payload.sub && dbState.ready) {
    const admin = await Admin.findById(payload.sub).select('-passwordHash').lean()
    if (admin?.active) req.admin = { ...admin, id: String(admin._id) }
  }
  next()
}

/**
 * CSRF guard for the admin portal: a browser may only change things from the
 * portal's own origin (or one listed in CORS_ORIGIN). Requests without an
 * Origin header — curl with `x-admin-secret` — are left alone.
 */
export function adminWriteAllowed(req, _res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
  const origin = req.get('origin')
  if (!origin) return next()
  let allowed = originAllowed(origin)
  try {
    allowed = allowed || new URL(origin).host === req.get('host')
  } catch {
    // A malformed Origin is simply not allowed.
  }
  if (!allowed) throw new HttpError(403, 'This origin is not allowed to use the admin API')
  next()
}

/** Whether a browser `Origin` header belongs to a site listed in CORS_ORIGIN. */
export function originAllowed(origin) {
  // "https://admin-weber.vercel.app/" and "https://admin-weber.vercel.app" are the same origin.
  const plain = (value) => value.replace(/\/+$/, '').toLowerCase()
  return env.corsOrigins.includes('*') || env.corsOrigins.includes(plain(origin))
}

/**
 * Guards /api/admin/*: an admin portal session, or the `x-admin-secret` header
 * for scripts and curl.
 */
export function requireAdmin(req, _res, next) {
  if (req.admin) return next()
  if (env.adminSecret && req.get('x-admin-secret') === env.adminSecret) return next()
  throw new HttpError(401, 'Sign in to the admin portal')
}
