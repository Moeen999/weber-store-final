import type { CollectionConfig } from 'payload'
import { adminOnly, ownerOrAdmin } from '@/lib/reseller-access'

export const ResellerOrders: CollectionConfig = {
  slug: 'reseller-orders',
  admin: {
    group: 'Reseller Program',
    useAsTitle: 'orderReference',
    defaultColumns: [
      'orderReference',
      'reseller',
      'currency',
      'retailTotal',
      'discountAmount',
      'finalTotal',
      'orderStatus',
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
    { name: 'orderReference', type: 'text', required: true, unique: true, index: true },
    {
      name: 'reseller',
      type: 'relationship',
      relationTo: 'resellers',
      required: true,
      index: true,
    },
    {
      name: 'lines',
      type: 'array',
      required: true,
      fields: [
        { name: 'productId', type: 'number', required: true },
        { name: 'productName', type: 'text', required: true },
        { name: 'variant', type: 'text', required: true },
        { name: 'quantity', type: 'number', required: true, min: 1 },
        { name: 'unitPrice', type: 'number', required: true, min: 0 },
        { name: 'subtotal', type: 'number', required: true, min: 0 },
        { name: 'discountPercentage', type: 'number', required: true, min: 0, max: 100 },
        { name: 'discountAmount', type: 'number', required: true, min: 0 },
        { name: 'total', type: 'number', required: true, min: 0 },
      ],
    },
    { name: 'currency', type: 'select', required: true, options: ['USD', 'PKR'] },
    { name: 'retailTotal', type: 'number', required: true },
    { name: 'discountAmount', type: 'number', required: true },
    { name: 'finalTotal', type: 'number', required: true },
    {
      name: 'orderStatus',
      type: 'select',
      defaultValue: 'pending',
      required: true,
      options: ['pending', 'confirmed', 'processing', 'fulfilled', 'cancelled'],
    },
  ],
  timestamps: true,
  versions: false,
}
