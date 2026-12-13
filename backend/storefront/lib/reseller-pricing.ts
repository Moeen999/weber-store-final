// Copied from frontend/src/lib/reseller-pricing.ts by `npm run sync:storefront` — edit the storefront's file, not this one.
// SHARED MODULE — also imported by backend/ (Node type-stripping + backend/src/config/ts-hooks.mjs).
// Keep it dependency-free apart from other @/lib or @/data modules.
export const RESELLER_DISCOUNT_PERCENTAGE = 10
export const RESELLER_DISCOUNT_MIN_QUANTITY = 5
export const RESELLER_DISCOUNT_MAX_QUANTITY = 20
export const RESELLER_BULK_MIN_QUANTITY = 21
export const RESELLER_WHATSAPP_URL = 'https://wa.me/923098367805'

export const roundStoreMoney = (value: number, currency: 'USD' | 'PKR') =>
  currency === 'PKR' ? Math.round(value) : Math.round(value * 100) / 100

type ResellerDiscountStatus =
  | {
      approvalStatus?: string | null
      accountStatus?: string | null
    }
  | null
  | undefined

export const isActiveReseller = (reseller: ResellerDiscountStatus) =>
  Boolean(reseller) &&
  reseller?.approvalStatus !== 'suspended' &&
  reseller?.accountStatus !== 'suspended'

export const isAutomaticResellerDiscountQuantity = (quantity: number) =>
  Number.isInteger(quantity) &&
  quantity >= RESELLER_DISCOUNT_MIN_QUANTITY &&
  quantity <= RESELLER_DISCOUNT_MAX_QUANTITY

export const getAutomaticResellerDiscountPercentage = (
  reseller: ResellerDiscountStatus,
  quantity: number,
) =>
  isActiveReseller(reseller) && isAutomaticResellerDiscountQuantity(quantity)
    ? RESELLER_DISCOUNT_PERCENTAGE
    : 0

export const calculateResellerLine = ({
  reseller,
  unitPrice,
  quantity,
  currency,
}: {
  reseller: ResellerDiscountStatus
  unitPrice: number
  quantity: number
  currency: 'USD' | 'PKR'
}) => {
  if (!Number.isFinite(unitPrice) || unitPrice < 0) {
    throw new Error('The product price is invalid.')
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error('The product quantity is invalid.')
  }
  const subtotal = roundStoreMoney(unitPrice * quantity, currency)
  const discountPercentage = getAutomaticResellerDiscountPercentage(reseller, quantity)
  const discountAmount = roundStoreMoney((subtotal * discountPercentage) / 100, currency)
  return {
    subtotal,
    discountPercentage,
    discountAmount,
    total: roundStoreMoney(subtotal - discountAmount, currency),
  }
}

export const buildResellerBulkWhatsAppUrl = ({
  resellerId,
  productName,
  plan,
  quantity,
  originalSubtotal,
}: {
  resellerId: string
  productName: string
  plan: string
  quantity: number
  originalSubtotal: string
}) => {
  const message = `Hello Weber Store!

I am a registered reseller and would like to request a custom bulk discount.

Reseller ID: ${resellerId}

Product: ${productName}

Subscription Plan: ${plan}

Quantity: ${quantity}

Original Subtotal: ${originalSubtotal}

Please share your best available bulk price.

Thank you!`
  return `${RESELLER_WHATSAPP_URL}?text=${encodeURIComponent(message)}`
}
