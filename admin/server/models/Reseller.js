/* Mirrored from backend/src/models/Reseller.js — do not edit here.
   Change the file in backend/src and run `npm run sync:admin-server` (in backend/). */

import { Schema, model } from 'mongoose'

const resellerSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    phoneNumber: { type: String, default: '' },
    businessName: { type: String, default: '' },
    whatsappNumber: { type: String, default: '' },
    country: { type: String, default: '' },
    website: { type: String, default: null },
    socialMediaLinks: { type: [{ url: String }], default: [] },
    businessType: { type: String, default: '' },
    expectedMonthlyVolume: { type: String, default: '' },
    productsInterested: { type: [String], default: [] },
    additionalInformation: { type: String, default: '' },
    termsAccepted: { type: Boolean, default: true },
    resellerId: { type: String, required: true, unique: true },
    emailVerified: { type: Boolean, default: true },
    approvalStatus: { type: String, enum: ['approved', 'suspended'], default: 'approved' },
    discountEligible: { type: Boolean, default: true },
    resetTokenHash: { type: String, default: null, select: false },
    resetTokenExpiresAt: { type: Date, default: null, select: false },
    loginNotificationAt: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true },
)

export const Reseller = model('Reseller', resellerSchema)
