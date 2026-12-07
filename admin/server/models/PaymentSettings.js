/* Mirrored from backend/src/models/PaymentSettings.js — do not edit here.
   Change the file in backend/src and run `npm run sync:admin-server` (in backend/). */

import mongoose, { Schema, model } from 'mongoose'

/** Singleton document with the store's receiving details per payment method. */
const paymentSettingsSchema = new Schema(
  {
    bank: {
      enabled: { type: Boolean, default: false },
      bankName: { type: String, default: '' },
      accountHolderName: { type: String, default: '' },
      accountNumber: { type: String, default: '' },
      iban: { type: String, default: '' },
      instructions: { type: String, default: '' },
    },
    jazzcash: {
      enabled: { type: Boolean, default: false },
      accountHolderName: { type: String, default: '' },
      receivingIdentifier: { type: String, default: '' },
      identifierLabel: { type: String, default: 'JazzCash receiving number' },
      instructions: { type: String, default: '' },
    },
    easypaisa: {
      enabled: { type: Boolean, default: false },
      accountHolderName: { type: String, default: '' },
      receivingNumber: { type: String, default: '' },
      instructions: { type: String, default: '' },
    },
    binance: {
      enabled: { type: Boolean, default: false },
      paymentType: { type: String, enum: ['binance_pay', 'crypto_transfer'], default: 'crypto_transfer' },
      binancePayId: { type: String, default: '' },
      cryptocurrency: { type: String, default: '' },
      network: { type: String, default: '' },
      walletAddress: { type: String, default: '' },
      memoTag: { type: String, default: '' },
      quoteValidityMinutes: { type: Number, default: 15, min: 1 },
      instructions: { type: String, default: '' },
    },
  },
  { timestamps: true },
)

export const PaymentSettings = model('PaymentSettings', paymentSettingsSchema)

export const DEFAULT_PAYMENT_SETTINGS = {
  bank: { enabled: false, bankName: '', accountHolderName: '', accountNumber: '', iban: '', instructions: '' },
  jazzcash: { enabled: false, accountHolderName: '', receivingIdentifier: '', identifierLabel: 'JazzCash receiving number', instructions: '' },
  easypaisa: { enabled: false, accountHolderName: '', receivingNumber: '', instructions: '' },
  binance: { enabled: false, paymentType: 'crypto_transfer', binancePayId: '', cryptocurrency: '', network: '', walletAddress: '', memoTag: '', quoteValidityMinutes: 15, instructions: '' },
}

/** Merge the stored singleton over the defaults (works with lean documents). */
export const withDefaults = (doc) => {
  const out = { ...DEFAULT_PAYMENT_SETTINGS, ...doc }
  for (const key of Object.keys(DEFAULT_PAYMENT_SETTINGS)) {
    out[key] = { ...DEFAULT_PAYMENT_SETTINGS[key], ...(doc?.[key] ?? {}) }
  }
  return out
}

export async function getPaymentSettings() {
  if (mongoose.connection.readyState !== 1) return withDefaults(null)
  const doc = await PaymentSettings.findOne().lean()
  return withDefaults(doc)
}
