import type { CollectionConfig } from 'payload'
import { adminOnly } from '@/lib/reseller-access'

export const ResellerVerifications: CollectionConfig = {
  slug: 'reseller-verifications',
  admin: { group: 'Reseller Program', hidden: true },
  access: { create: () => false, read: adminOnly, update: () => false, delete: adminOnly },
  fields: [
    {
      name: 'reseller',
      type: 'relationship',
      relationTo: 'resellers',
      required: true,
      index: true,
    },
    { name: 'otpHash', type: 'text', required: true, hidden: true },
    { name: 'expiresAt', type: 'date', required: true, index: true },
    { name: 'attempts', type: 'number', required: true, defaultValue: 0, min: 0, max: 5 },
    {
      name: 'deliveryStatus',
      type: 'select',
      defaultValue: 'pending',
      options: ['pending', 'accepted', 'failed'],
      index: true,
    },
    { name: 'sentAt', type: 'date', index: true },
    { name: 'providerMessageId', type: 'text', hidden: true },
    { name: 'usedAt', type: 'date' },
  ],
  timestamps: true,
  versions: false,
}
