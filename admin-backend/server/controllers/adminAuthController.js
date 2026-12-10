import { Admin } from '../models/Admin.js'
import {
  ADMIN_COOKIE,
  clearAdminCookie,
  hashPassword,
  isCrossOrigin,
  setAdminCookie,
  sha256,
  signAdminSession,
  verifyPassword,
} from '../lib/auth.js'
import { clientIp, emailPattern } from '../lib/request.js'
import { rateLimit } from '../lib/rateLimit.js'
import { asyncHandler } from '../middleware/error.js'
import { notifyAdminLogin } from '../services/alerts.js'

// 10 sign-in attempts per 15 minutes and IP address.
const checkLoginRateLimit = rateLimit({ windowMs: 15 * 60_000, max: 10 })
// One "somebody signed in" email per admin per hour.
const LOGIN_NOTICE_COOLDOWN_MS = 60 * 60_000
// Verified when the email is unknown, so the response takes the same time either way.
const DUMMY_HASH = hashPassword('not-a-real-password')

const publicAdmin = (admin) => ({
  id: String(admin._id ?? admin.id),
  email: admin.email,
  name: admin.name,
  lastLoginAt: admin.lastLoginAt ?? null,
})

/** POST /api/admin/auth/login { email, password, remember } */
export const adminLogin = asyncHandler(async (req, res) => {
  const rate = checkLoginRateLimit(sha256(clientIp(req)))
  if (!rate.allowed) {
    res.set('Retry-After', String(rate.retryAfter))
    return res.status(429).json({
      ok: false,
      message: 'Too many sign-in attempts. Please try again in a few minutes.',
    })
  }

  const email = String(req.body?.email ?? '')
    .trim()
    .toLowerCase()
    .slice(0, 160)
  const password = String(req.body?.password ?? '')
  if (!emailPattern.test(email) || !password || password.length > 200) {
    return res.status(400).json({ ok: false, message: 'Enter your email and password.' })
  }

  const admin = await Admin.findOne({ email }).select('+passwordHash')
  const valid = admin?.active && verifyPassword(password, admin.passwordHash)
  if (!valid) {
    verifyPassword(password, DUMMY_HASH)
    return res.status(401).json({ ok: false, message: 'Email or password is incorrect.' })
  }

  const { token, maxAge } = signAdminSession(admin, req.body?.remember === true)
  // Same site: the session stays in an httpOnly cookie. From another site (the portal
  // on Vercel, this API on its own domain) browsers increasingly refuse that cookie, so
  // the portal keeps the token itself and sends it back as a bearer token.
  const crossOrigin = isCrossOrigin(req)
  if (!crossOrigin) setAdminCookie(res, token, maxAge, req.secure)

  const now = new Date()
  const notify =
    !admin.loginNoticeAt || now.getTime() - new Date(admin.loginNoticeAt).getTime() > LOGIN_NOTICE_COOLDOWN_MS
  await Admin.updateOne(
    { _id: admin._id },
    { lastLoginAt: now, ...(notify ? { loginNoticeAt: now } : {}) },
  )

  if (notify) {
    // Awaited: a serverless host may freeze the request as soon as it has answered.
    await notifyAdminLogin({
      adminName: admin.name,
      adminEmail: admin.email,
      ip: clientIp(req),
      userAgent: String(req.get('user-agent') ?? '').slice(0, 200),
    })
  }
  res.json({ ok: true, admin: publicAdmin(admin), ...(crossOrigin ? { token } : {}) })
})

/** POST /api/admin/auth/logout */
export const adminLogout = asyncHandler(async (req, res) => {
  clearAdminCookie(res, req.secure)
  res.json({ ok: true })
})

/** GET /api/admin/auth/me — the signed-in admin (401 when the session is gone). */
export const adminMe = asyncHandler(async (req, res) => {
  res.json({ ok: true, admin: publicAdmin(req.admin) })
})
