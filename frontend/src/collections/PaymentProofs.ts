import type { CollectionConfig } from 'payload'
import { paymentAdminOnly, paymentProofCreate } from '@/lib/payment-access'

export const PaymentProofs: CollectionConfig = {
  slug: 'payment-proofs',
  admin: {
    group: 'Payment Verification',
    useAsTitle: 'orderReference',
    defaultColumns: ['orderReference', 'paymentMethod', 'filename', 'createdAt'],
  },
  access: {
    create: paymentProofCreate,
    read: paymentAdminOnly,
    update: paymentAdminOnly,
    delete: paymentAdminOnly,
  },
  fields: [
    { name: 'orderReference', type: 'text', required: true, index: true },
    {
      name: 'paymentMethod',
      type: 'select',
      required: true,
      options: ['bank_transfer', 'jazzcash', 'binance', 'easypaisa'],
    },
    { name: 'alt', type: 'text', required: true },
  ],
  upload: {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    filesRequiredOnCreate: true,
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'private, no-store')
      return headers
    },
  },
  timestamps: true,
  versions: false,
}
