import type { Access, CollectionConfig, FieldAccess, Where } from 'payload'
import { REVIEW_CATEGORIES } from '@/lib/review-types'

const adminOnly: Access = ({ req }) => req.user?.collection === 'admins'
const adminFieldOnly: FieldAccess = ({ req }) => req.user?.collection === 'admins'
const reviewNotificationOrAdmin: Access = ({ req }) =>
  req.user?.collection === 'admins' || req.context?.reviewNotification === true
const reviewNotificationOrAdminField: FieldAccess = ({ req }) =>
  req.user?.collection === 'admins' || req.context?.reviewNotification === true
const reviewSubmissionOrAdminField: FieldAccess = ({ req }) =>
  req.user?.collection === 'admins' || req.context?.reviewSubmission === true

const reviewCreate: Access = ({ req }) =>
  req.user?.collection === 'admins' || req.context?.reviewSubmission === true

const reviewRead: Access = ({ req }) => {
  if (req.user?.collection === 'admins') return true
  if (
    req.context?.reviewRateLimitCheck === true &&
    typeof req.context.reviewFingerprint === 'string'
  ) {
    return {
      submissionFingerprint: {
        equals: req.context.reviewFingerprint,
      },
    } as Where
  }
  return {
    status: {
      equals: 'approved',
    },
  } as Where
}

export const Reviews: CollectionConfig = {
  slug: 'reviews',
  labels: {
    singular: 'Customer Review',
    plural: 'Customer Reviews',
  },
  admin: {
    group: 'Customer Feedback',
    useAsTitle: 'title',
    defaultColumns: [
      'customerName',
      'rating',
      'category',
      'status',
      'verifiedPurchase',
      'createdAt',
    ],
    description:
      'Moderate customer feedback fairly. Verify purchase details before enabling the Verified Purchase badge.',
  },
  access: {
    create: reviewCreate,
    read: reviewRead,
    update: reviewNotificationOrAdmin,
    delete: adminOnly,
  },
  hooks: {
    beforeChange: [
      ({ data, operation, req }) => {
        if (operation === 'create' && req.user?.collection !== 'admins') {
          return {
            ...data,
            status: 'pending',
            verifiedPurchase: false,
            moderationNotes: undefined,
          }
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'customerName',
      type: 'text',
      required: true,
      maxLength: 80,
    },
    {
      name: 'customerEmail',
      type: 'email',
      required: true,
      access: {
        read: adminFieldOnly,
        update: adminFieldOnly,
      },
      admin: {
        position: 'sidebar',
        description: 'Private. Never displayed publicly.',
      },
    },
    {
      name: 'category',
      type: 'select',
      required: true,
      index: true,
      options: [...REVIEW_CATEGORIES],
    },
    {
      name: 'productOrService',
      label: 'Product or Service Name',
      type: 'text',
      required: true,
      maxLength: 140,
    },
    {
      name: 'rating',
      type: 'number',
      required: true,
      min: 1,
      max: 5,
      index: true,
    },
    {
      name: 'title',
      type: 'text',
      required: true,
      minLength: 5,
      maxLength: 120,
    },
    {
      name: 'review',
      type: 'textarea',
      required: true,
      minLength: 20,
      maxLength: 2000,
    },
    {
      name: 'orderReference',
      type: 'text',
      maxLength: 100,
      access: {
        read: adminFieldOnly,
        update: adminFieldOnly,
      },
      admin: {
        position: 'sidebar',
        description: 'Private verification reference. Never displayed publicly.',
      },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      index: true,
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Approved', value: 'approved' },
        { label: 'Rejected / Hidden', value: 'rejected' },
      ],
      access: {
        create: reviewSubmissionOrAdminField,
        update: adminFieldOnly,
      },
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'verifiedPurchase',
      type: 'checkbox',
      defaultValue: false,
      access: {
        create: reviewSubmissionOrAdminField,
        update: adminFieldOnly,
      },
      admin: {
        position: 'sidebar',
        description: 'Enable only after independently verifying the optional order reference.',
      },
    },
    {
      name: 'moderationNotes',
      type: 'textarea',
      access: {
        read: adminFieldOnly,
        create: adminFieldOnly,
        update: adminFieldOnly,
      },
      admin: {
        description: 'Internal notes. Never displayed publicly.',
      },
    },
    {
      name: 'consentConfirmed',
      type: 'checkbox',
      required: true,
      defaultValue: false,
      access: {
        read: adminFieldOnly,
        update: adminFieldOnly,
      },
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'consentedAt',
      type: 'date',
      access: {
        read: adminFieldOnly,
        update: adminFieldOnly,
      },
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'submissionFingerprint',
      type: 'text',
      required: true,
      index: true,
      access: {
        read: adminFieldOnly,
        update: adminFieldOnly,
      },
      admin: {
        hidden: true,
      },
    },
    {
      name: 'adminNotificationStatus',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Queued', value: 'queued' },
        { label: 'Accepted by Provider', value: 'accepted' },
        { label: 'Failed', value: 'failed' },
      ],
      access: {
        create: reviewNotificationOrAdminField,
        update: reviewNotificationOrAdminField,
      },
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'adminNotificationMessageId',
      type: 'text',
      access: {
        create: reviewNotificationOrAdminField,
        update: reviewNotificationOrAdminField,
      },
      admin: {
        hidden: true,
      },
    },
    {
      name: 'adminNotificationError',
      type: 'text',
      access: {
        create: reviewNotificationOrAdminField,
        update: reviewNotificationOrAdminField,
      },
      admin: {
        hidden: true,
      },
    },
  ],
  timestamps: true,
  versions: true,
}
