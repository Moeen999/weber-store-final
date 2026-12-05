import type { CollectionConfig } from 'payload'
import {
  adminOnly,
  isResellerAuthRequest,
  isResellerRegistrationRequest,
  resellerOrAdmin,
  resellerRegistrationOnly,
  resellerSystemOrAdminField,
} from '@/lib/reseller-access'
import { sendAccountStatusEmail } from '@/lib/reseller-email'

const categories = [
  'AI & Development',
  'Career & Professional',
  'Design & Creative',
  'Entertainment',
  'Gaming',
  'Marketing',
  'Office & Productivity',
  'Privacy & Security',
  'Social Media',
  'Streaming',
  'Utilities',
  'Video Editing',
  'VPN',
  'Writing & Research',
].map((label) => ({ label, value: label }))

export const Resellers: CollectionConfig = {
  slug: 'resellers',
  auth: {
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    tokenExpiration: 60 * 60 * 24 * 7,
  },
  admin: {
    group: 'Reseller Program',
    useAsTitle: 'businessName',
    defaultColumns: [
      'resellerId',
      'fullName',
      'whatsappNumber',
      'businessName',
      'email',
      'businessType',
      'website',
      'approvalStatus',
      'adminNotificationStatus',
      'loginNotificationStatus',
      'createdAt',
    ],
  },
  access: {
    admin: () => false,
    create: resellerRegistrationOnly,
    delete: adminOnly,
    read: (args) =>
      isResellerRegistrationRequest(args) || isResellerAuthRequest(args)
        ? true
        : resellerOrAdmin(args),
    update: (args) => (isResellerRegistrationRequest(args) ? true : resellerOrAdmin(args)),
  },
  fields: [
    { name: 'fullName', type: 'text', required: true },
    { name: 'phoneNumber', type: 'text' },
    { name: 'businessName', type: 'text', required: true },
    { name: 'whatsappNumber', type: 'text', required: true },
    { name: 'country', type: 'text', required: true },
    { name: 'website', type: 'text', label: 'Business Website' },
    {
      name: 'socialMediaLinks',
      type: 'array',
      label: 'Social Media Links',
      fields: [{ name: 'url', type: 'text', required: true }],
    },
    {
      name: 'businessType',
      type: 'select',
      required: true,
      options: ['Digital Products Reseller', 'Online Store Owner', 'Freelancer', 'Agency', 'Other'],
    },
    {
      name: 'expectedMonthlyVolume',
      type: 'select',
      required: true,
      options: ['5–20 units', '21–50 units', '51–100 units', '100+ units'],
    },
    { name: 'productsInterested', type: 'select', hasMany: true, options: categories },
    { name: 'additionalInformation', type: 'textarea' },
    { name: 'termsAccepted', type: 'checkbox', required: true },
    {
      name: 'resellerId',
      type: 'text',
      unique: true,
      index: true,
      access: {
        create: resellerSystemOrAdminField,
        update: resellerSystemOrAdminField,
      },
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'emailVerified',
      type: 'checkbox',
      defaultValue: true,
      access: {
        create: resellerSystemOrAdminField,
        update: ({ req }) => req.user?.collection === 'admins',
      },
      admin: { hidden: true },
    },
    {
      name: 'approvalStatus',
      type: 'select',
      label: 'Account Status',
      defaultValue: 'approved',
      required: true,
      options: [
        { label: 'Active', value: 'approved' },
        { label: 'Suspended', value: 'suspended' },
      ],
      access: {
        create: resellerSystemOrAdminField,
        update: resellerSystemOrAdminField,
      },
      admin: { position: 'sidebar' },
    },
    {
      name: 'discountEligible',
      type: 'checkbox',
      label: 'Automatic Reseller Pricing',
      defaultValue: true,
      access: {
        create: resellerSystemOrAdminField,
        update: resellerSystemOrAdminField,
      },
      admin: { hidden: true },
    },
    {
      name: 'reviewedAt',
      type: 'date',
      label: 'Status Changed At',
      access: {
        create: resellerSystemOrAdminField,
        update: resellerSystemOrAdminField,
      },
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'adminNotificationStatus',
      type: 'select',
      defaultValue: 'pending',
      options: ['pending', 'accepted', 'retry_pending'],
      access: {
        create: resellerSystemOrAdminField,
        update: resellerSystemOrAdminField,
      },
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'adminNotificationSentAt',
      type: 'date',
      access: {
        create: resellerSystemOrAdminField,
        update: resellerSystemOrAdminField,
      },
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'adminNotificationMessageId',
      type: 'text',
      hidden: true,
      access: {
        create: resellerSystemOrAdminField,
        update: resellerSystemOrAdminField,
      },
    },
    {
      name: 'adminNotificationAttempts',
      type: 'number',
      defaultValue: 0,
      min: 0,
      access: {
        create: resellerSystemOrAdminField,
        update: resellerSystemOrAdminField,
      },
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'adminNotificationLastError',
      type: 'text',
      hidden: true,
      access: {
        create: resellerSystemOrAdminField,
        update: resellerSystemOrAdminField,
      },
    },
    {
      name: 'loginNotificationStatus',
      type: 'select',
      options: ['accepted', 'retry_pending'],
      access: {
        create: resellerSystemOrAdminField,
        update: resellerSystemOrAdminField,
      },
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'loginNotificationAttemptedAt',
      type: 'date',
      access: {
        create: resellerSystemOrAdminField,
        update: resellerSystemOrAdminField,
      },
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'loginNotificationSentAt',
      type: 'date',
      access: {
        create: resellerSystemOrAdminField,
        update: resellerSystemOrAdminField,
      },
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'loginNotificationAttempts',
      type: 'number',
      defaultValue: 0,
      min: 0,
      access: {
        create: resellerSystemOrAdminField,
        update: resellerSystemOrAdminField,
      },
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'loginNotificationLastError',
      type: 'text',
      hidden: true,
      access: {
        create: resellerSystemOrAdminField,
        update: resellerSystemOrAdminField,
      },
    },
  ],
  hooks: {
    beforeChange: [
      ({ data, operation, originalDoc, req }) => {
        if (
          operation === 'update' &&
          req.user?.collection === 'admins' &&
          data.approvalStatus &&
          data.approvalStatus !== originalDoc?.approvalStatus
        ) {
          data.reviewedAt = new Date().toISOString()
          data.discountEligible = data.approvalStatus !== 'suspended'
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, operation, previousDoc, req }) => {
        if (
          operation === 'update' &&
          req.user?.collection === 'admins' &&
          ['approved', 'suspended'].includes(previousDoc?.approvalStatus) &&
          doc.approvalStatus !== previousDoc?.approvalStatus
        ) {
          try {
            await sendAccountStatusEmail(doc.email, doc.approvalStatus, doc.resellerId)
          } catch (error) {
            console.error('[reseller-status-email]', {
              event: 'delivery_failed',
              resellerId: doc.resellerId,
              status: doc.approvalStatus,
              error: error instanceof Error ? error.message : 'Unknown email error',
            })
          }
        }
      },
    ],
  },
  timestamps: true,
  versions: false,
}
