/* Mirrored from backend/src/models/PaymentAuditEvent.js — do not edit here.
   Change the file in backend/src and run `npm run sync:admin-server` (in backend/). */

import { Schema, model } from 'mongoose'

/** Append-only trail of payment events per order. */
const paymentAuditEventSchema = new Schema(
  {
    event: { type: String, required: true },
    orderReference: { type: String, required: true, index: true },
    details: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
)

export const PaymentAuditEvent = model('PaymentAuditEvent', paymentAuditEventSchema)
