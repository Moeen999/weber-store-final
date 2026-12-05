import type { GlobalConfig } from 'payload'
import { paymentAdminOnlyGlobal, paymentSettingsRead } from '@/lib/payment-access'

export const PaymentSettings: GlobalConfig = {
  slug: 'payment-settings',
  label: 'Payment Method Settings',
  admin: { group: 'Payment Verification' },
  access: {
    read: paymentSettingsRead,
    update: paymentAdminOnlyGlobal,
  },
  hooks: {
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        await req.payload.create({
          collection: 'payment-audit-events',
          data: {
            event: 'payment_settings_updated',
            actorEmail: req.user?.email,
            details: {
              enabledMethods: ['bank', 'jazzcash', 'binance', 'easypaisa'].filter(
                (method) => doc?.[method]?.enabled,
              ),
              previousEnabledMethods: ['bank', 'jazzcash', 'binance', 'easypaisa'].filter(
                (method) => previousDoc?.[method]?.enabled,
              ),
            },
          },
          overrideAccess: true,
          req,
        })
      },
    ],
  },
  fields: [
    {
      name: 'bank',
      type: 'group',
      label: 'Bank Transfer',
      fields: [
        { name: 'enabled', type: 'checkbox', defaultValue: false },
        { name: 'bankName', type: 'text' },
        { name: 'accountHolderName', type: 'text' },
        { name: 'accountNumber', type: 'text' },
        { name: 'iban', type: 'text' },
        { name: 'instructions', type: 'textarea' },
      ],
    },
    {
      name: 'jazzcash',
      type: 'group',
      label: 'JazzCash',
      fields: [
        { name: 'enabled', type: 'checkbox', defaultValue: false },
        { name: 'accountHolderName', type: 'text' },
        { name: 'receivingIdentifier', type: 'text' },
        {
          name: 'identifierLabel',
          type: 'text',
          defaultValue: 'JazzCash receiving number',
          admin: { description: 'For example, “JazzCash receiving number” or “JazzCash IBAN”.' },
        },
        { name: 'instructions', type: 'textarea' },
      ],
    },
    {
      name: 'binance',
      type: 'group',
      label: 'Binance',
      fields: [
        { name: 'enabled', type: 'checkbox', defaultValue: false },
        {
          name: 'paymentType',
          type: 'select',
          options: [
            { label: 'Binance Pay', value: 'binance_pay' },
            { label: 'Cryptocurrency wallet transfer', value: 'crypto_transfer' },
          ],
        },
        { name: 'binancePayId', type: 'text' },
        { name: 'cryptocurrency', type: 'text' },
        { name: 'network', type: 'text' },
        { name: 'walletAddress', type: 'text' },
        { name: 'memoTag', type: 'text' },
        { name: 'quoteValidityMinutes', type: 'number', defaultValue: 15, min: 5, max: 120 },
        { name: 'instructions', type: 'textarea' },
      ],
    },
    {
      name: 'easypaisa',
      type: 'group',
      label: 'Easypaisa (Optional)',
      fields: [
        { name: 'enabled', type: 'checkbox', defaultValue: false },
        { name: 'accountHolderName', type: 'text' },
        { name: 'receivingNumber', type: 'text' },
        { name: 'instructions', type: 'textarea' },
      ],
    },
  ],
  versions: true,
}
