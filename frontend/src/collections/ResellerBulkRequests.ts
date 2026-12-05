import type { CollectionConfig } from 'payload'
import { adminOnly, ownerOrAdmin } from '@/lib/reseller-access'

export const ResellerBulkRequests: CollectionConfig = {
  slug: 'reseller-bulk-requests',
  admin: {
    group: 'Reseller Program',
    useAsTitle: 'productName',
    defaultColumns: [
      'reseller',
      'productName',
      'variant',
      'quantity',
      'status',
      'approvedDiscount',
      'createdAt',
    ],
  },
  access: {
    create: ({ req }) => req.user?.collection === 'resellers',
    read: ownerOrAdmin(),
    update: adminOnly,
    delete: adminOnly,
  },
  fields: [
    {
      name: 'reseller',
      type: 'relationship',
      relationTo: 'resellers',
      required: true,
      index: true,
    },
    { name: 'productId', type: 'number', required: true },
    { name: 'productName', type: 'text', required: true },
    { name: 'variant', type: 'text', required: true },
    { name: 'quantity', type: 'number', required: true, min: 21 },
    { name: 'currency', type: 'select', required: true, options: ['USD', 'PKR'] },
    { name: 'originalTotal', type: 'number', required: true },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'requested',
      required: true,
      options: ['requested', 'reviewing', 'approved', 'rejected', 'expired'],
    },
    { name: 'approvedDiscount', type: 'number', min: 0, max: 100 },
    { name: 'finalTotal', type: 'number', min: 0 },
    { name: 'adminNotes', type: 'textarea' },
  ],
  timestamps: true,
  versions: false,
}
