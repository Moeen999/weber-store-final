import type { GlobalConfig } from 'payload'

export const ResellerEmailSettings: GlobalConfig = {
  slug: 'reseller-email-settings',
  label: 'Email Notification Settings',
  admin: {
    group: 'Reseller Program',
  },
  access: {
    read: ({ req }) => req.user?.collection === 'admins',
    update: () => false,
  },
  fields: [
    {
      name: 'diagnostics',
      type: 'ui',
      admin: {
        components: {
          Field: '@/components/admin/EmailNotificationSettings#EmailNotificationSettings',
        },
      },
    },
  ],
}
