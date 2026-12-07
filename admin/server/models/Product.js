/* Mirrored from backend/src/models/Product.js — do not edit here.
   Change the file in backend/src and run `npm run sync:admin-server` (in backend/). */

import { Schema, model } from 'mongoose'

const detailLists = {
  premiumFeatures: { type: [String], default: [] },
  activationMethod: { type: [String], default: [] },
  activationRequirements: { type: [String], default: [] },
  importantNotes: { type: [String], default: [] },
}

/**
 * One product of the storefront catalogue. `productId` is the number the
 * storefront, the pricing code and the AI assistant all know it by (101–180 are
 * the products the site shipped with; the admin portal adds 181 and up).
 */
const productSchema = new Schema(
  {
    productId: { type: Number, required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    brand: { type: String, required: true, trim: true, maxlength: 60 },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    duration: { type: String, required: true, trim: true, maxlength: 60 },
    price: { type: Number, required: true, min: 0.5, max: 10000 },
    originalPrice: { type: Number, default: null },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviews: { type: Number, default: null, min: 0 },
    delivery: { type: String, default: null, maxlength: 80 },
    badge: { type: String, default: null, maxlength: 60 },
    stock: { type: String, default: null, maxlength: 40 },
    description: { type: String, default: '', maxlength: 800 },
    mark: { type: String, default: '', maxlength: 6 },
    visual: { type: String, enum: ['pearl', 'graphite', 'silver', 'onyx'], default: 'pearl' },
    // Cloudinary URL of an uploaded picture; when empty the storefront uses its built-in brand artwork.
    image: { type: String, default: null },
    imagePublicId: { type: String, default: null },
    details: { type: new Schema(detailLists, { _id: false }), default: () => ({}) },
    // Whether the "What you get / activation" sections are shown on the storefront.
    detailsPublished: { type: Boolean, default: true },
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    // Deleting a product in the admin portal stamps this instead of dropping the
    // document, so its id is never reused and past orders stay unambiguous.
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
)

productSchema.index({ brand: 1 })
productSchema.index({ deletedAt: 1 })

export const Product = model('Product', productSchema)

/**
 * A product document in the shape the storefront and the pricing code expect
 * (`Product` in frontend/src/data/catalogue.ts). Used by both servers: the store
 * API for its catalogue feed and the admin portal for its inventory list.
 */
export function toStorefrontProduct(doc) {
  const product = {
    id: doc.productId,
    name: doc.name,
    brand: doc.brand,
    category: doc.category,
    duration: doc.duration,
    price: doc.price,
    tag: doc.duration,
    description: doc.description ?? '',
    mark: doc.mark ?? '',
    visual: doc.visual ?? 'pearl',
    rating: doc.rating ?? 0,
  }
  for (const key of ['originalPrice', 'reviews', 'delivery', 'badge', 'stock', 'image']) {
    if (doc[key] !== null && doc[key] !== undefined && doc[key] !== '') product[key] = doc[key]
  }
  return product
}
