import { pricing } from '../shared/index.js'
import { ResellerBulkRequest } from '../models/ResellerBulkRequest.js'
import { getCatalogue } from './catalogue.js'

const { calculateResellerLine, isActiveReseller, RESELLER_BULK_MIN_QUANTITY, roundStoreMoney } =
  pricing

/**
 * Server-side order totals. Prices always come from the catalogue — never from
 * the client. Active resellers get 10% on 5–20 units; 21+ units need an
 * approved custom quotation.
 */
export async function calculateOrder({ productIds, currency, reseller }) {
  if (!productIds.length || productIds.length > 500) throw new Error('Your cart is invalid.')
  const quantities = new Map()
  for (const value of productIds) {
    if (!Number.isInteger(value)) throw new Error('Your cart is invalid.')
    quantities.set(Number(value), (quantities.get(Number(value)) ?? 0) + 1)
  }

  const eligibleReseller = isActiveReseller(reseller)
  const quotations =
    eligibleReseller && reseller
      ? await ResellerBulkRequest.find({
          reseller: reseller.id,
          status: 'approved',
          currency,
        })
          .sort({ updatedAt: -1 })
          .limit(100)
          .lean()
      : []

  // Every product that is for sale right now (database, or the built-in catalogue).
  const { products } = await getCatalogue()
  const lines = [...quantities.entries()].map(([productId, quantity]) => {
    const product = products.find((entry) => entry.id === productId)
    if (!product) throw new Error('Your cart contains an unavailable product.')
    const quotation = quotations.find(
      (entry) =>
        quantity >= RESELLER_BULK_MIN_QUANTITY &&
        entry.productId === productId &&
        entry.quantity === quantity,
    )
    if (eligibleReseller && quantity >= RESELLER_BULK_MIN_QUANTITY && !quotation) {
      throw new Error(
        `${product.name} — ${product.duration ?? product.tag} requires an approved custom quotation at 21+ units.`,
      )
    }
    const unitPrice = currency === 'PKR' ? product.price * 280 : product.price
    const automaticPricing = calculateResellerLine({ reseller, unitPrice, quantity, currency })
    const subtotal = automaticPricing.subtotal
    const quotedTotal =
      quotation?.finalTotal != null ? roundStoreMoney(Number(quotation.finalTotal), currency) : null
    const approvedDiscount = quotation ? Number(quotation.approvedDiscount ?? 0) : 0
    if (
      quotation &&
      (!Number.isFinite(approvedDiscount) ||
        approvedDiscount < 0 ||
        approvedDiscount > 100 ||
        (quotedTotal != null &&
          (!Number.isFinite(quotedTotal) || quotedTotal < 0 || quotedTotal > subtotal)))
    ) {
      throw new Error(`The approved quotation for ${product.name} is invalid.`)
    }
    const discountAmount =
      quotedTotal != null
        ? roundStoreMoney(subtotal - quotedTotal, currency)
        : quotation
          ? roundStoreMoney((subtotal * approvedDiscount) / 100, currency)
          : automaticPricing.discountAmount
    const total =
      quotedTotal ??
      (quotation ? roundStoreMoney(subtotal - discountAmount, currency) : automaticPricing.total)
    const discountPercentage =
      quotation && quotedTotal != null && subtotal > 0
        ? (discountAmount / subtotal) * 100
        : quotation
          ? approvedDiscount
          : automaticPricing.discountPercentage
    return {
      productId,
      productName: product.name,
      plan: product.brand ?? product.category,
      duration: product.duration ?? product.tag,
      quantity,
      unitPrice,
      subtotal,
      discountPercentage,
      discountAmount,
      total,
    }
  })

  const subtotal = roundStoreMoney(
    lines.reduce((sum, line) => sum + line.subtotal, 0),
    currency,
  )
  const discountAmount = roundStoreMoney(
    lines.reduce((sum, line) => sum + line.discountAmount, 0),
    currency,
  )
  return {
    lines,
    subtotal,
    discountAmount,
    finalTotal: roundStoreMoney(subtotal - discountAmount, currency),
  }
}
