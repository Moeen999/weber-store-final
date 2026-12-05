import type { Access, CollectionConfig } from 'payload'

const adminOnly: Access = ({ req }) => req.user?.collection === 'admins'
const emailSystemOrAdmin: Access = ({ req }) =>
  req.user?.collection === 'admins' || req.context?.emailSystem === true

export const EmailNotifications: CollectionConfig = {
  slug: 'email-notifications',
  labels: {
    singular: 'Email Notification',
    plural: 'Email Notifications',
  },
  admin: {
    group: 'Reseller Program',
    useAsTitle: 'subject',
    defaultColumns: [
      'notificationType',
      'resellerId',
      'recipient',
      'status',
      'retryCount',
      'lastAttemptAt',
    ],
  },
  access: {
    create: emailSystemOrAdmin,
    read: emailSystemOrAdmin,
    update: emailSystemOrAdmin,
    delete: adminOnly,
  },
  fields: [
    { name: 'notificationKey', type: 'text', required: true, unique: true, index: true },
    {
      name: 'notificationType',
      type: 'select',
      required: true,
      index: true,
      options: [
        { label: 'Reseller Registration', value: 'reseller_registration' },
        { label: 'Reseller Login', value: 'reseller_login' },
        { label: 'Customer Review', value: 'customer_review' },
        { label: 'Administrator Test', value: 'admin_test' },
      ],
    },
    { name: 'reseller', type: 'relationship', relationTo: 'resellers', index: true },
    { name: 'review', type: 'relationship', relationTo: 'reviews', index: true },
    { name: 'resellerId', type: 'text', index: true },
    { name: 'recipient', type: 'email', required: true },
    { name: 'provider', type: 'text', required: true, defaultValue: 'Resend' },
    { name: 'subject', type: 'text', required: true },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'queued',
      index: true,
      options: [
        { label: 'Queued', value: 'queued' },
        { label: 'Sending', value: 'sending' },
        { label: 'Accepted by Provider', value: 'accepted' },
        { label: 'Delivered', value: 'delivered' },
        { label: 'Failed', value: 'failed' },
        { label: 'Retrying', value: 'retrying' },
      ],
    },
    { name: 'providerMessageId', type: 'text', index: true },
    { name: 'providerResponse', type: 'text' },
    { name: 'errorCategory', type: 'text' },
    { name: 'errorMessage', type: 'text' },
    { name: 'retryCount', type: 'number', required: true, defaultValue: 0, min: 0 },
    { name: 'maxRetries', type: 'number', required: true, defaultValue: 3, min: 1, max: 5 },
    { name: 'queuedAt', type: 'date', required: true },
    { name: 'lastAttemptAt', type: 'date' },
    { name: 'acceptedAt', type: 'date' },
    { name: 'deliveredAt', type: 'date' },
    {
      name: 'message',
      type: 'json',
      required: true,
      admin: {
        hidden: true,
        description: 'Server-owned notification payload. Never contains passwords or tokens.',
      },
    },
  ],
  timestamps: true,
  versions: false,
}
