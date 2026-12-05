import { Schema, Types, model } from 'mongoose'

/** Order placed from the reseller account dashboard (WB-R-…). */
const resellerOrderSchema = new Schema(
  {
    orderReference: { type: String, required: true, unique: true },
    reseller: { type: Types.ObjectId, ref: 'Reseller', required: true, index: true },
    lines: { type: [Schema.Types.Mixed], default: [] },
    currency: { type: String, enum: ['USD', 'PKR'], default: 'USD' },
    retailTotal: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    finalTotal: { type: Number, default: 0 },
    orderStatus: { type: String, default: 'pending' },
  },
  { timestamps: true },
)

export const ResellerOrder = model('ResellerOrder', resellerOrderSchema)
