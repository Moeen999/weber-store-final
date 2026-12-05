import type { Access, FieldAccess } from 'payload'

type ResellerRequestAccess = {
  context?: Record<string, unknown>
  user?: { collection?: string } | null
}

const isAdminRequest = (req: ResellerRequestAccess) => req.user?.collection === 'admins'

const isRegistrationRequest = (req: ResellerRequestAccess) =>
  req.context?.resellerRegistration === true

const isAuthRequest = (req: ResellerRequestAccess) => req.context?.resellerAuth === true

export const isPayloadAdmin = ({ req }: Parameters<Access>[0]) => isAdminRequest(req)

export const adminOnly: Access = (args) => isPayloadAdmin(args)

export const isResellerRegistrationRequest = ({ req }: Parameters<Access>[0]) =>
  isRegistrationRequest(req)

export const isResellerAuthRequest = ({ req }: Parameters<Access>[0]) => isAuthRequest(req)

export const resellerRegistrationOnly: Access = (args) => isResellerRegistrationRequest(args)

export const resellerSystemOrAdminField: FieldAccess = ({ req }) =>
  isAdminRequest(req) || isRegistrationRequest(req) || isAuthRequest(req)

export const resellerOrAdmin: Access = ({ req }) => {
  if (req.user?.collection === 'admins') return true
  if (req.user?.collection !== 'resellers') return false
  return { id: { equals: req.user.id } }
}

export const ownerOrAdmin =
  (field = 'reseller'): Access =>
  ({ req }) => {
    if (req.user?.collection === 'admins') return true
    if (req.user?.collection !== 'resellers') return false
    return { [field]: { equals: req.user.id } }
  }
