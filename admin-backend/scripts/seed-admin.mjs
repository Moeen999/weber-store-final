// Creates (or updates) an admin portal account. The portal has no registration
// page — this script is the only way an admin comes to exist.
//
//   npm run seed:admin -- name@example.com                  → generates a password, printed once
//   npm run seed:admin -- name@example.com "a-password"     → sets that password
//   npm run seed:admin -- name@example.com "a-password" "Display name"
//
// Run it from admin-backend/ (it reads admin-backend/.env). Accounts are stored in the database.
import 'dotenv/config'
import crypto from 'node:crypto'
import mongoose from 'mongoose'
import { env } from '../server/config/env.js'
import { Admin } from '../server/models/Admin.js'
import { hashPassword } from '../server/lib/auth.js'

const [email, password, name] = process.argv.slice(2)
const usage = 'Usage: npm run seed:admin -- <email> ["password"] ["display name"]'

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error(usage)
  process.exit(1)
}
if (password && password.length < 10) {
  console.error('The password must have at least 10 characters.')
  process.exit(1)
}

const generated = !password
const finalPassword = password ?? crypto.randomBytes(15).toString('base64url')

await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10_000 })

const admin = await Admin.findOneAndUpdate(
  { email: email.trim().toLowerCase() },
  {
    passwordHash: hashPassword(finalPassword),
    ...(name ? { name: name.trim().slice(0, 60) } : {}),
    active: true,
  },
  { upsert: true, new: true, setDefaultsOnInsert: true },
).lean()

console.log(`\nAdmin account ready: ${admin.email}${admin.name ? ` (${admin.name})` : ''}`)
if (generated) {
  console.log(`Password (shown only this once — save it now): ${finalPassword}`)
} else {
  console.log('Password updated to the one you gave.')
}
console.log('Sign in at the admin portal (development: http://localhost:3001)\n')

await mongoose.disconnect()
