/* Mirrored from backend/src/models/Order.js — do not edit here.
   Change the file in backend/src and run `npm run sync:admin-server` (in backend/). */

import { Schema, Types, model } from 'mongoose'

/** Customer checkout order (WB-…). `accessToken` gates the payment page. */
const orderSchema = new Schema(
  {
    orderReference: { type: String, required: true, unique: true },
    accessToken: { type: String, required: true, select: false },
    customerName: { type: String, default: '' },
    customerEmail: { type: String, required: true, lowercase: true, trim: true },
    customerPhone: { type: String, default: '' },
    reseller: { type: Types.ObjectId, ref: 'Reseller', default: null },
    lines: { type: [Schema.Types.Mixed], default: [] },
    currency: { type: String, enum: ['USD', 'PKR'], default: 'USD' },
    subtotal: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    finalTotal: { type: Number, default: 0 },
    status: {
      type: String,
      default: 'awaiting_payment',
    },
  },
  { timestamps: true },
)

export const Order = model('Order', orderSchema)
