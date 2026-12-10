import { Schema, model } from 'mongoose'

/**
 * Admin portal account. The store API does not use it — it is kept here only as the
 * reference copy of the schema the admin API (admin-backend/) owns. There is no public
 * registration: accounts are created once with `npm run seed:admin -- <email>` there.
 */
const adminSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, default: 'Admin', trim: true, maxlength: 60 },
    active: { type: Boolean, default: true },
    lastLoginAt: { type: Date, default: null },
    // Throttles the "someone signed in" notification to one email per admin per hour.
    loginNoticeAt: { type: Date, default: null },
  },
  { timestamps: true },
)

export const Admin = model('Admin', adminSchema)
