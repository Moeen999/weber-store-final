import type { Access, FieldAccess } from 'payload'

type PaymentRequest = {
  context?: Record<string, unknown>
  user?: { collection?: string } | null
}

const isAdmin = (req: PaymentRequest) => req.user?.collection === 'admins'
const hasContext = (req: PaymentRequest, key: string) => req.context?.[key] === true

export const paymentAdminOnly: Access = ({ req }) => isAdmin(req)
export const paymentAdminOnlyGlobal: Access = ({ req }) => isAdmin(req)
export const paymentSettingsRead: Access = ({ req }) =>
  isAdmin(req) || hasContext(req, 'paymentCustomer')
export const paymentOrderRead: Access = ({ req }) => {
  if (isAdmin(req) || hasContext(req, 'paymentCustomer')) return true
  if (req.user?.collection !== 'resellers') return false
  return { reseller: { equals: (req.user as { id?: string | number }).id } }
}
export const paymentSubmissionRead: Access = ({ req }) =>
  isAdmin(req) || hasContext(req, 'paymentSubmission')
export const checkoutOrderCreate: Access = ({ req }) =>
  isAdmin(req) || hasContext(req, 'checkoutOrder')
export const paymentProofCreate: Access = ({ req }) =>
  isAdmin(req) || hasContext(req, 'paymentSubmission')
export const paymentSubmissionCreate: Access = ({ req }) =>
  isAdmin(req) || hasContext(req, 'paymentSubmission')
export const paymentSystemOrAdmin: Access = ({ req }) =>
  isAdmin(req) || hasContext(req, 'paymentSystem')
export const paymentSystemOrAdminField: FieldAccess = ({ req }) =>
  isAdmin(req) ||
  hasContext(req, 'paymentSystem') ||
  hasContext(req, 'checkoutOrder') ||
  hasContext(req, 'paymentSubmission') ||
  hasContext(req, 'paymentCustomer')
