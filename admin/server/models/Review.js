/* Mirrored from backend/src/models/Review.js — do not edit here.
   Change the file in backend/src and run `npm run sync:admin-server` (in backend/). */

import { Schema, model } from 'mongoose'

/** Customer review. Publicly visible once an admin sets status to "approved". */
const reviewSchema = new Schema(
  {
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true, lowercase: true, trim: true },
    category: { type: String, required: true },
    productOrService: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, required: true },
    review: { type: String, required: true },
    orderReference: { type: String, default: '' },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    verifiedPurchase: { type: Boolean, default: false },
    consentConfirmed: { type: Boolean, default: true },
    consentedAt: { type: Date },
    submissionFingerprint: { type: String, default: '' },
  },
  { timestamps: true },
)

reviewSchema.index({ status: 1, createdAt: -1 })

export const Review = model('Review', reviewSchema)
