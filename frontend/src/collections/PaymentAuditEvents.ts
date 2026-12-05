import type { CollectionConfig } from 'payload'
import { paymentAdminOnly } from '@/lib/payment-access'

export const PaymentAuditEvents: CollectionConfig = {
  slug: 'payment-audit-events',
  admin: {
    group: 'Payment Verification',
    useAsTitle: 'event',
    defaultColumns: ['event', 'orderReference', 'actorEmail', 'createdAt'],
  },
  access: {
    create: () => false,
    read: paymentAdminOnly,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'event', type: 'text', required: true, index: true },
    { name: 'orderReference', type: 'text', index: true },
    { name: 'actorEmail', type: 'email' },
    { name: 'details', type: 'json' },
  ],
  timestamps: true,
  versions: false,
}
