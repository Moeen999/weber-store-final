import type { CollectionConfig } from 'payload'
import { revalidatePath, revalidateTag } from 'next/cache'
import { adminOnly, isPayloadAdmin } from '@/lib/reseller-access'

export const PRODUCT_DETAILS_CACHE_TAG = 'product-fulfillment-details'

const storefrontPaths = [
  '/',
  '/about',
  '/bulk-pricing',
  '/catalogue',
  '/contact',
  '/customer-guide',
  '/process',
  '/services',
  '/track-order',
]

const revalidateStorefrontDetails = () => {
  revalidateTag(PRODUCT_DETAILS_CACHE_TAG, 'max')
  for (const path of storefrontPaths) revalidatePath(path)
  revalidatePath('/catalogue/[slug]', 'page')
}

const textList = (name: string, label: string, required = false) => ({
  name,
  label,
  type: 'array' as const,
  ...(required ? { required: true, minRows: 1 } : {}),
  fields: [{ name: 'text', label: 'Text', type: 'text' as const, required: true }],
})

export const ProductFulfillmentDetails: CollectionConfig = {
  slug: 'product-fulfillment-details',
  labels: {
    singular: 'Product Fulfilment Detail',
    plural: 'Product Fulfilment Details',
  },
  admin: {
    group: 'Store Catalogue',
    useAsTitle: 'productName',
    defaultColumns: ['productId', 'productName', 'reviewStatus', 'publishToStore', 'updatedAt'],
    description:
      'Customer-safe product features and activation guidance. Review all unconfirmed procedures before changing their status.',
  },
  access: {
    create: adminOnly,
    read: (args) => (isPayloadAdmin(args) ? true : { publishToStore: { equals: true } }),
    update: adminOnly,
    delete: adminOnly,
  },
  fields: [
    {
      name: 'productId',
      label: 'Store Product ID',
      type: 'number',
      required: true,
      unique: true,
      index: true,
      min: 101,
      max: 160,
      admin: {
        description: 'Must match the existing Weber Store catalogue product ID (101–160).',
      },
    },
    {
      name: 'productName',
      label: 'Exact Product / Variant Name',
      type: 'text',
      required: true,
      admin: {
        description: 'Keep this aligned with the existing catalogue variant name.',
      },
    },
    textList('premiumFeatures', 'Premium Features', true),
    textList('activationMethod', 'Customer Activation Method', true),
    textList('activationRequirements', 'Customer Requirements'),
    textList('importantNotes', 'Important Customer Notes'),
    {
      name: 'reviewStatus',
      label: 'Procedure Review Status',
      type: 'select',
      required: true,
      defaultValue: 'needs-review',
      options: [
        { label: 'Needs admin review', value: 'needs-review' },
        { label: 'Administrator verified', value: 'verified' },
      ],
      admin: {
        position: 'sidebar',
        description:
          'Keep unconfirmed procedures marked “Needs admin review” until fulfilment staff verifies them.',
      },
    },
    {
      name: 'publishToStore',
      label: 'Show these customer-safe details in the store',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description:
          'Only enable after checking that customer-facing fields contain no passwords, credentials, private notes, or unsupported guarantees.',
      },
    },
    {
      name: 'fulfillmentInstructions',
      label: 'Internal Fulfilment / Activation Instructions',
      type: 'textarea',
      access: {
        read: ({ req }) => req.user?.collection === 'admins',
        create: ({ req }) => req.user?.collection === 'admins',
        update: ({ req }) => req.user?.collection === 'admins',
      },
      admin: {
        description:
          'Staff-only operational procedure. Never place customer passwords or reusable credentials here.',
      },
    },
    {
      name: 'internalNotes',
      label: 'Internal Admin Notes',
      type: 'textarea',
      access: {
        read: ({ req }) => req.user?.collection === 'admins',
        create: ({ req }) => req.user?.collection === 'admins',
        update: ({ req }) => req.user?.collection === 'admins',
      },
      admin: {
        description: 'Never exposed to storefront customers.',
      },
    },
  ],
  hooks: {
    afterChange: [
      ({ doc }) => {
        revalidateStorefrontDetails()
        return doc
      },
    ],
    afterDelete: [
      ({ doc }) => {
        revalidateStorefrontDetails()
        return doc
      },
    ],
  },
  timestamps: true,
  versions: false,
}
