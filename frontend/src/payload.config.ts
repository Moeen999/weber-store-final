import path from 'path'
import { buildFigmaConfig } from '@payloadcms/figma'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { en as adminLanguage } from '@payloadcms/translations/languages/en'
import { fileURLToPath } from 'url'
import { Admins } from './collections/Admins'
import { Media } from './collections/Media'
import { Folders } from './collections/Folders'
import { Tags } from './collections/Tags'
import { Resellers } from './collections/Resellers'
import { ResellerVerifications } from './collections/ResellerVerifications'
import { ResellerDiscountRules } from './collections/ResellerDiscountRules'
import { ResellerOrders } from './collections/ResellerOrders'
import { ResellerBulkRequests } from './collections/ResellerBulkRequests'
import { ProductFulfillmentDetails } from './collections/ProductFulfillmentDetails'
import { Orders } from './collections/Orders'
import { PaymentProofs } from './collections/PaymentProofs'
import { PaymentSubmissions } from './collections/PaymentSubmissions'
import { PaymentAuditEvents } from './collections/PaymentAuditEvents'
import { EmailNotifications } from './collections/EmailNotifications'
import { Reviews } from './collections/Reviews'
import { PaymentSettings } from './globals/PaymentSettings'
import { ResellerEmailSettings } from './globals/ResellerEmailSettings'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildFigmaConfig({
  admin: {
    user: Admins.slug,
    constrainWidth: true,
    dashboard: {
      widgets: [],
      defaultLayout: [
        { widgetSlug: 'activity', width: 'full' },
        { widgetSlug: 'collections', width: 'full' },
      ],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
    components: {
      views: {
        resellers: {
          Component: '@/components/admin/ResellersRedirect#ResellersRedirect',
          path: '/resellers',
          exact: true,
        },
      },
    },
  },
  i18n: {
    fallbackLanguage: 'en',
    supportedLanguages: { en: adminLanguage },
  },
  collections: [
    Admins,
    Media,
    Folders,
    Tags,
    Resellers,
    ResellerVerifications,
    ResellerDiscountRules,
    ResellerOrders,
    ResellerBulkRequests,
    ProductFulfillmentDetails,
    Orders,
    PaymentProofs,
    PaymentSubmissions,
    PaymentAuditEvents,
    EmailNotifications,
    Reviews,
  ],
  globals: [PaymentSettings, ResellerEmailSettings],
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  localization: {
    locales: [{ code: 'en', label: 'English' }],
    fallback: true,
    defaultLocale: 'en',
  },
  plugins: [mcpPlugin({})],
  figma: {},
})
