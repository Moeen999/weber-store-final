/* Mirrored from backend/src/models/PaymentSubmission.js — do not edit here.
   Change the file in backend/src and run `npm run sync:admin-server` (in backend/). */

import { Schema, Types, model } from 'mongoose'

/** A customer's payment proof for an order, reviewed by an admin. */
const paymentSubmissionSchema = new Schema(
  {
    orderReference: { type: String, required: true, index: true },
    order: { type: Types.ObjectId, ref: 'Order', required: true },
    customerName: { type: String, default: '' },
    customerEmail: { type: String, default: '' },
    customerPhone: { type: String, default: '' },
    senderName: { type: String, required: true },
    senderIdentifier: { type: String, required: true },
    transactionReference: { type: String, required: true },
    paymentMethod: {
      type: String,
      enum: ['bank_transfer', 'jazzcash', 'binance', 'easypaisa'],
      required: true,
    },
    requiredAmount: { type: Number, default: 0 },
    amountTransferred: { type: Number, default: 0 },
    settlementCurrency: { type: String, default: 'PKR' },
    quoteCreatedAt: { type: String, default: null },
    quoteExpiresAt: { type: String, default: null },
    paymentDate: { type: Date },
    notes: { type: String, default: '' },
    proof: {
      provider: { type: String, enum: ['local', 'cloudinary'], default: 'local' },
      filename: String,
      /** Local file path (provider "local") or the Cloudinary URL (provider "cloudinary"). */
      path: String,
      publicId: String,
      mimetype: String,
      size: Number,
    },
    status: {
      type: String,
      enum: ['pending', 'verified', 'rejected', 'additional_information_required'],
      default: 'pending',
    },
    reviewReason: { type: String, default: '' },
    emailDelivery: {
      status: { type: String, default: 'pending' },
      providerMessageId: { type: String, default: null },
      attemptedAt: { type: Date, default: null },
      errorCode: { type: String, default: null },
    },
  },
  { timestamps: true },
)

export const PaymentSubmission = model('PaymentSubmission', paymentSubmissionSchema)
