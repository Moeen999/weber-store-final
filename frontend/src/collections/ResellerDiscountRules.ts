import type { CollectionConfig } from 'payload'
import { adminOnly } from '@/lib/reseller-access'

export const ResellerDiscountRules: CollectionConfig = {
  slug: 'reseller-discount-rules',
  admin: {
    group: 'Reseller Program',
    useAsTitle: 'name',
    defaultColumns: [
      'name',
      'minimumQuantity',
      'maximumQuantity',
      'discountPercentage',
      'requiresAdminQuote',
      'active',
    ],
  },
  access: { create: adminOnly, read: adminOnly, update: adminOnly, delete: adminOnly },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'minimumQuantity', type: 'number', required: true, min: 1 },
    { name: 'maximumQuantity', type: 'number', min: 1 },
    { name: 'discountPercentage', type: 'number', required: true, min: 0, max: 100 },
    { name: 'requiresAdminQuote', type: 'checkbox', defaultValue: false },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
  timestamps: true,
  versions: false,
}
