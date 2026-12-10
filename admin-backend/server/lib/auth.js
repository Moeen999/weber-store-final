import crypto from 'node:crypto'
import { env } from '../config/env.js'

/** Name of the reseller session cookie (same as the previous Next.js session). */
export const SESSION_COOKIE = 'app-session'
const DAY = 60 * 60 * 24

/* ---------- passwords (scrypt — no native deps) ---------- */

export function hashPassword(password) {
  const salt = crypto.randomBytes(16)
  const hash = crypto.scryptSync(password, salt, 64)
  return `${salt.toString('hex')}:${hash.toString('hex')}`
}

export function verifyPassword(password, stored) {
  const [saltHex, hashHex] = String(stored ?? '').split(':')
  if (!saltHex || !hashHex) return false
  const actual = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), 64)
  const expected = Buffer.from(hashHex, 'hex')
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected)
}

/* ---------- session tokens (HS256 JWT) ---------- */

export function signSession(reseller, remember) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const iat = Math.floor(Date.now() / 1000)
  const maxAge = remember ? 30 * DAY : DAY
  const header = encode({ alg: 'HS256', typ: 'JWT' })
  const payload = encode({ sub: String(reseller._id), email: reseller.email, iat, exp: iat + maxAge })
  const signature = crypto
    .createHmac('sha256', env.jwtSecret)
    .update(`${header}.${payload}`)
    .digest('base64url')
  return { token: `${header}.${payload}.${signature}`, maxAge }
}

export function verifySession(token) {
  const [header, payload, signature] = String(token ?? '').split('.')
  if (!header || !payload || !signature) return null
  const expected = crypto.createHmac('sha256', env.jwtSecret).update(`${header}.${payload}`).digest()
  const given = Buffer.from(signature, 'base64url')
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString())
    if (typeof data.sub !== 'string' || (data.exp && data.exp * 1000 < Date.now())) return null
    return data
  } catch {
    return null
  }
}

/* ---------- cookie helpers ---------- */

const cookieOptions = () =>
  `Path=/; HttpOnly; SameSite=Lax${env.isProd ? '; Secure' : ''}`

export function readSessionToken(req) {
  const match = (req.headers.cookie ?? '').match(/(?:^|;\s*)app-session=([^;]*)/)
  return match ? decodeURIComponent(match[1]) : null
}

export function setSessionCookie(res, token, maxAge) {
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${token}; ${cookieOptions()}; Max-Age=${maxAge}`)
}

export function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; ${cookieOptions()}; Max-Age=0`)
}

/* ---------- admin portal session (its own cookie, signed the same way) ---------- */

export const ADMIN_COOKIE = 'admin-session'

/**
 * Session token for the admin portal. It carries `scope: 'admin'`, so a reseller
 * session can never open the admin endpoints — or the other way round.
 */
export function signAdminSession(admin, remember) {
  const maxAge = remember ? 30 * DAY : 12 * 60 * 60
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const iat = Math.floor(Date.now() / 1000)
  const header = encode({ alg: 'HS256', typ: 'JWT' })
  const payload = encode({ scope: 'admin', sub: String(admin._id), email: admin.email, iat, exp: iat + maxAge })
  const signature = crypto
    .createHmac('sha256', env.jwtSecret)
    .update(`${header}.${payload}`)
    .digest('base64url')
  return { token: `${header}.${payload}.${signature}`, maxAge }
}

/**
 * The portal's session token: the httpOnly cookie, or — when the portal is hosted on
 * another site and the browser refuses that cookie — `Authorization: Bearer <token>`.
 */
export function readAdminToken(req) {
  const match = (req.headers.cookie ?? '').match(/(?:^|;\s*)admin-session=([^;]*)/)
  if (match) return decodeURIComponent(match[1])
  const [scheme, token] = String(req.headers.authorization ?? '').split(' ')
  return scheme?.toLowerCase() === 'bearer' && token ? token.trim() : null
}

/** True when a browser on another site sent the request (its Origin is not this API's host). */
export function isCrossOrigin(req) {
  const origin = req.get('origin')
  if (!origin) return false
  try {
    return new URL(origin).host !== req.get('host')
  } catch {
    return false
  }
}

const adminCookieOptions = { path: '/', httpOnly: true, sameSite: env.adminCookieSameSite }

/** `secure` follows the request (`req.secure`); a "none" cookie only exists over HTTPS. */
export function setAdminCookie(res, token, maxAge, secure = false) {
  res.cookie(ADMIN_COOKIE, token, {
    ...adminCookieOptions,
    secure: env.adminCookieSameSite === 'none' || secure,
    maxAge: maxAge * 1000,
  })
}

export function clearAdminCookie(res, secure = false) {
  res.clearCookie(ADMIN_COOKIE, {
    ...adminCookieOptions,
    secure: env.adminCookieSameSite === 'none' || secure,
  })
}

/* ---------- misc ---------- */

export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString('hex')
export const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex')

/** Unique public reseller id, e.g. WEB-RES-042917 */
export async function generateResellerId(Reseller) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const id = `WEB-RES-${crypto.randomInt(1, 1_000_000).toString().padStart(6, '0')}`
    if (!(await Reseller.exists({ resellerId: id }))) return id
  }
  throw new Error('Could not generate a unique reseller ID')
}
