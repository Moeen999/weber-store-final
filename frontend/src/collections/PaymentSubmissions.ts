import type { CollectionConfig } from 'payload'
import {
  paymentAdminOnly,
  paymentSubmissionRead,
  paymentSubmissionCreate,
  paymentSystemOrAdmin,
  paymentSystemOrAdminField,
} from '@/lib/payment-access'

const orderStatusByPaymentStatus: Record<
  string,
  | 'pending_payment_verification'
  | 'payment_verified'
  | 'payment_rejected'
  | 'additional_information_required'
> = {
  pending: 'pending_payment_verification',
  verified: 'payment_verified',
  rejected: 'payment_rejected',
  additional_information_required: 'additional_information_required',
}

export const PaymentSubmissions: CollectionConfig = {
  slug: 'payment-submissions',
  admin: {
    group: 'Payment Verification',
    useAsTitle: 'orderReference',
    defaultColumns: [
      'orderReference',
      'customerName',
      'paymentMethod',
      'amountTransferred',
      'status',
      'createdAt',
    ],
    description: 'Verify payments against the actual receiving account before changing status.',
  },
  access: {
    create: paymentSubmissionCreate,
    read: paymentSubmissionRead,
    update: paymentSystemOrAdmin,
    delete: paymentAdminOnly,
  },
  hooks: {
    beforeChange: [
      ({ data, operation }) => {
        if (
          operation === 'update' &&
          data?.status === 'rejected' &&
          !String(data?.reviewReason ?? '').trim()
        ) {
          throw new Error('A rejection reason is required.')
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, operation, req }) => {
        if (operation !== 'update' || doc.status === previousDoc?.status) return
        const orderId = typeof doc.order === 'object' && doc.order ? doc.order.id : doc.order
        if (!orderId) return
        await req.payload.update({
          collection: 'orders',
          id: orderId,
          data: { status: orderStatusByPaymentStatus[doc.status] },
          context: { paymentSystem: true },
          overrideAccess: true,
          req,
        })
        await req.payload.create({
          collection: 'payment-audit-events',
          data: {
            event: `payment_${doc.status}`,
            orderReference: doc.orderReference,
            actorEmail: req.user?.email,
            details: {
              previousStatus: previousDoc?.status,
              status: doc.status,
              reason: doc.reviewReason || undefined,
            },
          },
          overrideAccess: true,
          req,
        })
      },
    ],
  },
  fields: [
    { name: 'orderReference', type: 'text', required: true, unique: true, index: true },
    {
      name: 'order',
      type: 'relationship',
      relationTo: 'orders',
      required: true,
      unique: true,
      index: true,
    },
    { name: 'customerName', type: 'text', required: true },
    { name: 'customerEmail', type: 'email', required: true },
    { name: 'customerPhone', type: 'text', required: true },
    { name: 'senderName', type: 'text', required: true },
    { name: 'senderIdentifier', type: 'text', required: true },
    { name: 'transactionReference', type: 'text', required: true, index: true },
    {
      name: 'paymentMethod',
      type: 'select',
      required: true,
      options: [
        { label: 'Bank Transfer', value: 'bank_transfer' },
        { label: 'JazzCash', value: 'jazzcash' },
        { label: 'Binance', value: 'binance' },
        { label: 'Easypaisa', value: 'easypaisa' },
      ],
    },
    { name: 'requiredAmount', type: 'number', required: true, min: 0 },
    { name: 'amountTransferred', type: 'number', required: true, min: 0 },
    { name: 'settlementCurrency', type: 'text', required: true },
    { name: 'quoteCreatedAt', type: 'date' },
    { name: 'quoteExpiresAt', type: 'date' },
    { name: 'paymentDate', type: 'date', required: true },
    { name: 'notes', type: 'textarea' },
    {
      name: 'proof',
      type: 'upload',
      relationTo: 'payment-proofs',
      required: true,
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'Pending Payment Verification', value: 'pending' },
        { label: 'Payment Verified', value: 'verified' },
        { label: 'Payment Rejected', value: 'rejected' },
        { label: 'Additional Information Required', value: 'additional_information_required' },
      ],
      admin: { position: 'sidebar' },
      access: { create: paymentSystemOrAdminField, update: paymentSystemOrAdminField },
    },
    {
      name: 'reviewReason',
      type: 'textarea',
      admin: {
        description:
          'Required when rejecting; use this to request corrected or additional information.',
      },
    },
    {
      name: 'emailDelivery',
      type: 'group',
      access: { create: paymentSystemOrAdminField, update: paymentSystemOrAdminField },
      fields: [
        {
          name: 'status',
          type: 'select',
          options: ['pending', 'accepted', 'failed'],
          defaultValue: 'pending',
        },
        { name: 'providerMessageId', type: 'text' },
        { name: 'attemptedAt', type: 'date' },
        { name: 'errorCode', type: 'text' },
      ],
    },
  ],
  timestamps: true,
  versions: true,
}
