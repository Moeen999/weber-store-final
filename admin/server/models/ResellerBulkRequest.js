/* Mirrored from backend/src/models/ResellerBulkRequest.js — do not edit here.
   Change the file in backend/src and run `npm run sync:admin-server` (in backend/). */

import { Schema, Types, model } from 'mongoose'

/** A reseller's request for a custom quotation (21+ units). */
const resellerBulkRequestSchema = new Schema(
  {
    reseller: { type: Types.ObjectId, ref: 'Reseller', required: true, index: true },
    productId: { type: Number, required: true },
    productName: { type: String, required: true },
    variant: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    currency: { type: String, enum: ['USD', 'PKR'], default: 'USD' },
    originalTotal: { type: Number, default: 0 },
    status: { type: String, enum: ['requested', 'approved', 'rejected'], default: 'requested' },
    approvedDiscount: { type: Number, default: 0, min: 0, max: 100 },
    finalTotal: { type: Number, default: null, min: 0 },
    adminNotes: { type: String, default: '' },
  },
  { timestamps: true },
)

export const ResellerBulkRequest = model('ResellerBulkRequest', resellerBulkRequestSchema)
