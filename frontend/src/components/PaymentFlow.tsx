'use client'

import Image from 'next/image'
import { DragEvent, FormEvent, useEffect, useMemo, useState } from 'react'
import { readJsonResponse } from '@/lib/read-json-response'

type Currency = 'USD' | 'PKR'
type Reseller = {
  fullName: string
  email: string
} | null
type Line = {
  productId: number
  productName: string
  plan: string
  duration?: string | null
  quantity: number
  unitPrice: number
  subtotal: number
  discountPercentage: number
  discountAmount: number
  total: number
}
type Order = {
  orderReference: string
  customerName: string
  customerEmail: string
  customerPhone: string
  lines: Line[]
  currency: Currency
  subtotal: number
  discountAmount: number
  finalTotal: number
  status?: string
  createdAt?: string
}
type Method = {
  id: 'bank_transfer' | 'jazzcash' | 'binance' | 'easypaisa'
  title: string
  subtitle: string
  settlementCurrency: string
  requiredAmount: number
  quoteCreatedAt?: string
  quoteExpiresAt?: string
  instructions?: string | null
  details: Record<string, string | null>
}
type CheckoutLine = {
  product: {
    id: number
    name: string
    brand?: string
    category: string
    duration?: string
    tag: string
    price: number
  }
  quantity: number
  unitPrice: number
  subtotal: number
  discount: number
  total: number
}

const money = (value: number, currency: string) =>
  currency === 'PKR'
    ? `Rs. ${value.toLocaleString('en-US')}`
    : `${currency === 'USD' ? '$' : `${currency} `}${value.toLocaleString('en-US', {
        minimumFractionDigits: value % 1 ? 2 : 0,
        maximumFractionDigits: currency === 'USDT' ? 6 : 2,
      })}`

const statusLabel = (status?: string) =>
  ({
    awaiting_payment: 'Awaiting Payment',
    pending_payment_verification: 'Pending Payment Verification',
    payment_verified: 'Payment Verified',
    payment_rejected: 'Payment Rejected',
    additional_information_required: 'Additional Information Required',
    completed: 'Completed',
    cancelled: 'Cancelled',
  })[status ?? ''] ??
  status?.replaceAll('_', ' ') ??
  ''

function Progress({ active }: { active: 'checkout' | 'payment' | 'verification' }) {
  const steps = ['Cart', 'Checkout', 'Payment', 'Verification']
  const activeIndex = active === 'checkout' ? 1 : active === 'payment' ? 2 : 3
  return (
    <div className="payment-progress" aria-label="Checkout progress">
      {steps.map((step, index) => (
        <div className={index <= activeIndex ? 'active' : ''} key={step}>
          <i>{index < activeIndex ? '✓' : index + 1}</i>
          <span>{step}</span>
        </div>
      ))}
    </div>
  )
}

function OrderSummary({ order, title = 'Order Summary' }: { order: Order; title?: string }) {
  return (
    <aside className="payment-summary">
      <span className="payment-kicker">{title}</span>
      <strong className="payment-order-reference">
        {order.orderReference || 'Checkout review'}
      </strong>
      <div className="payment-summary-lines">
        {order.lines.map((line) => (
          <article key={line.productId}>
            <div>
              <b>{line.productName}</b>
              <small>
                {line.plan} · {line.duration} · Qty {line.quantity} ·{' '}
                {money(line.unitPrice, order.currency)} each
              </small>
              <small>Original subtotal: {money(line.subtotal, order.currency)}</small>
              {line.discountPercentage === 10 &&
                line.discountAmount > 0 &&
                line.quantity >= 5 &&
                line.quantity <= 20 && (
                  <small>
                    10% Reseller Discount Applied: −{money(line.discountAmount, order.currency)}
                  </small>
                )}
              {line.discountAmount > 0 &&
                (line.discountPercentage !== 10 || line.quantity < 5 || line.quantity > 20) && (
                  <small>
                    Approved custom quotation: −{money(line.discountAmount, order.currency)}
                  </small>
                )}
            </div>
            <strong>{money(line.total, order.currency)}</strong>
          </article>
        ))}
      </div>
      <dl className="payment-totals">
        <div>
          <dt>Subtotal</dt>
          <dd>{money(order.subtotal, order.currency)}</dd>
        </div>
        {order.discountAmount > 0 && (
          <div className="payment-discount">
            <dt>Reseller Discount</dt>
            <dd>−{money(order.discountAmount, order.currency)}</dd>
          </div>
        )}
        <div className="payment-final">
          <dt>Final Payable Amount</dt>
          <dd>{money(order.finalTotal, order.currency)}</dd>
        </div>
      </dl>
    </aside>
  )
}

export function CheckoutFlow({
  lines,
  currency,
  reseller,
}: {
  lines: CheckoutLine[]
  currency: Currency
  reseller: Reseller
}) {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const subtotal = lines.reduce((sum, line) => sum + line.subtotal, 0)
  const discountAmount = lines.reduce((sum, line) => sum + line.discount, 0)
  const order: Order = {
    orderReference: '',
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    currency,
    lines: lines.map((line) => ({
      productId: line.product.id,
      productName: line.product.name,
      plan: line.product.brand ?? line.product.category,
      duration: line.product.duration ?? line.product.tag,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      subtotal: line.subtotal,
      discountPercentage: line.subtotal ? (line.discount / line.subtotal) * 100 : 0,
      discountAmount: line.discount,
      total: line.total,
    })),
    subtotal,
    discountAmount,
    finalTotal: subtotal - discountAmount,
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    setErrors({})
    const form = new FormData(event.currentTarget)
    const response = await fetch('/api/checkout/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productIds: lines.flatMap((line) =>
          Array.from({ length: line.quantity }, () => line.product.id),
        ),
        currency,
        customerName: form.get('customerName'),
        customerEmail: form.get('customerEmail'),
        customerPhone: form.get('customerPhone'),
      }),
    })
    const result = await response.json().catch(() => ({}))
    if (!response.ok) {
      setErrors(result.errors ?? { form: result.message ?? 'Unable to create your order.' })
      setSubmitting(false)
      return
    }
    window.sessionStorage.setItem(
      'weber-payment-access',
      JSON.stringify({
        orderReference: result.order.orderReference,
        accessToken: result.order.accessToken,
      }),
    )
    window.location.href = `/payment?order=${encodeURIComponent(result.order.orderReference)}&token=${encodeURIComponent(result.order.accessToken)}`
  }

  if (!lines.length) {
    return (
      <main className="inner-page page-shell payment-page">
        <div className="payment-empty">
          <span className="payment-kicker">Checkout</span>
          <h1>Your cart is empty.</h1>
          <p>Add a product from the catalogue before continuing to checkout.</p>
          <a className="button button-dark" href="/catalogue">
            Back to Catalogue
          </a>
        </div>
      </main>
    )
  }

  return (
    <main className="inner-page page-shell payment-page">
      <header className="payment-heading">
        <span className="eyebrow">Secure manual checkout</span>
        <h1>Review your order.</h1>
        <p>Confirm your contact details and order summary before continuing to payment.</p>
      </header>
      <Progress active="checkout" />
      <div className="checkout-layout">
        <form className="payment-form-card" onSubmit={submit}>
          <div className="payment-section-heading">
            <span>Customer Details</span>
            <h2>Where should we send order updates?</h2>
          </div>
          <div className="payment-form-grid">
            <label>
              <span>Full Name</span>
              <input
                name="customerName"
                defaultValue={reseller?.fullName ?? ''}
                placeholder="Enter your full name"
                required
              />
              {errors.customerName && <small className="field-error">{errors.customerName}</small>}
            </label>
            <label>
              <span>Email Address</span>
              <input
                name="customerEmail"
                type="email"
                defaultValue={reseller?.email ?? ''}
                placeholder="Enter your email address"
                required
              />
              {errors.customerEmail && (
                <small className="field-error">{errors.customerEmail}</small>
              )}
            </label>
            <label className="payment-field-wide">
              <span>Phone / WhatsApp Number</span>
              <input name="customerPhone" placeholder="+92 3XX XXXXXXX" required />
              {errors.customerPhone && (
                <small className="field-error">{errors.customerPhone}</small>
              )}
            </label>
          </div>
          {errors.cart && <p className="form-message error">{errors.cart}</p>}
          {errors.form && <p className="form-message error">{errors.form}</p>}
          <button className="button button-dark payment-submit" disabled={submitting}>
            {submitting ? 'Creating Order…' : 'Continue to Payment →'}
          </button>
        </form>
        <OrderSummary order={order} />
      </div>
    </main>
  )
}

const defaultInstructions: Record<Method['id'], string[]> = {
  bank_transfer: [
    'Open your banking application and select Bank Transfer.',
    'Enter Weber Store’s official receiving account details shown here.',
    'Transfer the exact payable amount and save the successful receipt.',
    'Return to Weber Store, enter the transaction details, and upload your screenshot.',
  ],
  jazzcash: [
    'Open JazzCash and select the appropriate money transfer option.',
    'Enter the official Weber Store receiving details and confirm the recipient.',
    'Transfer the exact payable amount and save the successful receipt.',
    'Return here, enter the sender details and transaction ID, then upload your screenshot.',
  ],
  binance: [
    'Review the configured payment type, supported asset, and network.',
    'Copy the verified receiving details and verify the selected network before sending.',
    'Send the exact required amount and record the order ID or transaction hash.',
    'Upload the confirmation and submit the details for manual verification.',
  ],
  easypaisa: [
    'Open Easypaisa and enter the official receiving details shown here.',
    'Transfer the exact payable amount and save the successful receipt.',
    'Return here, enter your transaction reference, and upload your screenshot.',
  ],
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className="payment-copy"
      onClick={async () => {
        await navigator.clipboard.writeText(value)
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1600)
      }}
    >
      {copied ? 'Copied' : `Copy ${label}`}
    </button>
  )
}

function MethodDetails({ method }: { method: Method }) {
  const entries: Array<[string, string | null]> =
    method.id === 'bank_transfer'
      ? [
          ['Bank Name', method.details.bankName],
          ['Account Holder', method.details.accountHolderName],
          ['Account Number', method.details.accountNumber],
          ['IBAN', method.details.iban],
        ]
      : method.id === 'binance'
        ? [
            [
              'Payment Type',
              method.details.paymentType === 'crypto_transfer'
                ? 'Cryptocurrency wallet transfer'
                : 'Binance Pay',
            ],
            ['Supported Asset', method.details.cryptocurrency],
            ['Required Network', method.details.network],
            ['Receiving Wallet', method.details.walletAddress],
            ['Binance Pay ID', method.details.binancePayId],
            ['Memo / Tag', method.details.memoTag],
          ]
        : [
            [
              method.details.identifierLabel ?? 'Receiving Details',
              method.details.receivingIdentifier,
            ],
            ['Account Holder', method.details.accountHolderName],
          ]
  return (
    <div className="method-expanded">
      <div className="method-account-details">
        {entries
          .filter((entry): entry is [string, string] => Boolean(entry[1]))
          .map(([label, value]) => (
            <div key={label}>
              <span>{label}</span>
              <b>{value}</b>
              {(label.includes('Number') ||
                label.includes('IBAN') ||
                label.includes('Wallet') ||
                label.includes('ID') ||
                label.includes('Details')) &&
                value && <CopyButton value={value} label={label} />}
            </div>
          ))}
      </div>
      {method.id === 'binance' && method.details.qrCode && (
        <div className="binance-qr">
          <Image
            src={method.details.qrCode}
            alt="QR code for the configured Binance wallet address"
            width={180}
            height={180}
            unoptimized
          />
          <small>Scan only after confirming the asset and network.</small>
        </div>
      )}
      <div className="exact-payment">
        <span>Exact amount to transfer</span>
        <strong>{money(method.requiredAmount, method.settlementCurrency)}</strong>
        {method.quoteExpiresAt && (
          <small>
            Quote valid until{' '}
            {new Date(method.quoteExpiresAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </small>
        )}
      </div>
      <div className="payment-instructions">
        <strong>Payment Instructions</strong>
        <ol>
          {(method.instructions?.split('\n').filter(Boolean) ?? defaultInstructions[method.id]).map(
            (instruction) => (
              <li key={instruction}>{instruction}</li>
            ),
          )}
        </ol>
      </div>
      {method.id === 'binance' && (
        <div className="payment-warning">
          Verify the selected asset and BNB Smart Chain (BEP20) network before sending. Binance Pay
          and on-chain transfers are not interchangeable. Never share passwords, OTP codes, seed
          phrases, or private keys.
        </div>
      )}
    </div>
  )
}

export function PaymentFlow() {
  const [order, setOrder] = useState<Order | null>(null)
  const [methods, setMethods] = useState<Method[]>([])
  const [selected, setSelected] = useState<Method | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [proof, setProof] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const orderReference = params.get('order')
    const accessToken = params.get('token')
    if (!orderReference || !accessToken) {
      setLoadError('Your secure order link is missing. Return to checkout and try again.')
      setLoading(false)
      return
    }
    fetch(
      `/api/payment/options?order=${encodeURIComponent(orderReference)}&token=${encodeURIComponent(accessToken)}`,
    )
      .then(async (response) => {
        const result = await readJsonResponse<{
          ok: boolean
          message?: string
          order?: Order
          methods?: Method[]
        }>(response)
        if (!response.ok || !result?.order || !Array.isArray(result.methods)) {
          throw new Error(
            result?.message ??
              'We could not load the payment methods right now. Your order is safe—please try again.',
          )
        }
        setOrder(result.order)
        setMethods(result.methods)
        setSelected(result.methods[0] ?? null)
      })
      .catch((error) =>
        setLoadError(error instanceof Error ? error.message : 'Unable to load payment details.'),
      )
      .finally(() => setLoading(false))
  }, [])

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview],
  )

  const chooseProof = (file?: File) => {
    if (!file) return
    setErrors((current) => ({ ...current, proof: '' }))
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrors((current) => ({ ...current, proof: 'Upload a JPG, PNG, or WebP image.' }))
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((current) => ({ ...current, proof: 'The screenshot must be 5 MB or smaller.' }))
      return
    }
    if (preview) URL.revokeObjectURL(preview)
    setProof(file)
    setPreview(URL.createObjectURL(file))
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!order || !selected) return
    if (selected.quoteExpiresAt && Date.now() > new Date(selected.quoteExpiresAt).getTime()) {
      setErrors({
        form: 'This Binance quote has expired. Refresh the page for a new quote before sending.',
      })
      return
    }
    if (!proof) {
      setErrors({ proof: 'Upload your payment screenshot.' })
      return
    }
    setSubmitting(true)
    setErrors({})
    const access = JSON.parse(window.sessionStorage.getItem('weber-payment-access') ?? '{}')
    const form = new FormData(event.currentTarget)
    form.set('orderReference', order.orderReference)
    form.set(
      'accessToken',
      access.accessToken ?? new URLSearchParams(window.location.search).get('token') ?? '',
    )
    form.set('paymentMethod', selected.id)
    form.set('proof', proof)
    const response = await fetch('/api/payment/submit', { method: 'POST', body: form })
    const result = await response.json().catch(() => ({}))
    if (!response.ok) {
      setErrors(
        result.errors ?? { form: result.message ?? 'Unable to save your payment submission.' },
      )
      setSubmitting(false)
      return
    }
    window.localStorage.removeItem('weber-store-cart')
    window.sessionStorage.setItem('weber-payment-confirmation', JSON.stringify(result.order))
    window.location.href = '/payment/success'
  }

  if (loading)
    return (
      <main className="inner-page page-shell payment-page">
        <div className="payment-empty">
          <h1>Loading secure payment details…</h1>
        </div>
      </main>
    )
  if (loadError || !order) {
    return (
      <main className="inner-page page-shell payment-page">
        <div className="payment-empty">
          <h1>Payment details unavailable.</h1>
          <p>{loadError}</p>
          <a className="button button-dark" href="/checkout">
            Return to Checkout
          </a>
        </div>
      </main>
    )
  }

  return (
    <main className="inner-page page-shell payment-page">
      <header className="payment-heading">
        <span className="eyebrow">Secure manual payment</span>
        <h1>Complete Your Payment</h1>
        <p>
          Choose your preferred payment method, transfer the exact amount to Weber Store, and submit
          your payment details for verification.
        </p>
      </header>
      <Progress active="payment" />
      <section className="payment-method-section">
        <div className="payment-section-heading">
          <span>Payment Options</span>
          <h2>Select Your Payment Method</h2>
        </div>
        {methods.length ? (
          <div className="payment-method-grid">
            {methods.map((method) => (
              <article
                className={`payment-method-card ${selected?.id === method.id ? 'selected' : ''}`}
                key={method.id}
              >
                <button type="button" className="method-select" onClick={() => setSelected(method)}>
                  <i>{selected?.id === method.id ? '✓' : ''}</i>
                  <span>
                    <b>{method.title}</b>
                    <small>{method.subtitle}</small>
                  </span>
                </button>
                {selected?.id === method.id && <MethodDetails method={method} />}
              </article>
            ))}
          </div>
        ) : (
          <div className="payment-warning">
            No complete payment method is currently enabled. Please contact Weber Store support.
          </div>
        )}
      </section>
      {selected && (
        <div className="checkout-layout payment-submission-layout">
          <form className="payment-form-card" onSubmit={submit}>
            <div className="payment-section-heading">
              <span>Verification Details</span>
              <h2>Enter Your Payment Details</h2>
              <p>
                After completing your transfer, provide the information below so our team can verify
                your payment.
              </p>
            </div>
            <div className="payment-form-grid">
              <label>
                <span>Full Name</span>
                <input value={order.customerName} readOnly />
              </label>
              <label>
                <span>Email Address</span>
                <input value={order.customerEmail} readOnly />
              </label>
              <label>
                <span>Phone / WhatsApp Number</span>
                <input value={order.customerPhone} readOnly />
              </label>
              <label>
                <span>Payment Method</span>
                <input value={selected.title} readOnly />
              </label>
              <label>
                <span>Sender Account Holder Name</span>
                <input
                  name="senderName"
                  placeholder="Enter the name of the person who sent the payment"
                  required
                />
                {errors.senderName && <small className="field-error">{errors.senderName}</small>}
              </label>
              <label>
                <span>
                  {selected.id === 'binance'
                    ? selected.details.paymentType === 'binance_pay'
                      ? 'Binance Pay Order ID'
                      : 'Sender Wallet / Account Information'
                    : selected.id === 'bank_transfer'
                      ? 'Masked Sender Account / Last Four Digits'
                      : 'Sender Wallet Number'}
                </span>
                <input
                  name="senderIdentifier"
                  placeholder={
                    selected.id === 'bank_transfer'
                      ? 'Example: account ending 1234'
                      : 'Enter the sender identifier'
                  }
                  required
                />
                {errors.senderIdentifier && (
                  <small className="field-error">{errors.senderIdentifier}</small>
                )}
              </label>
              <label>
                <span>
                  {selected.id === 'binance' && selected.details.paymentType === 'crypto_transfer'
                    ? 'Blockchain Transaction Hash'
                    : 'Transaction ID / Reference Number'}
                </span>
                <input
                  name="transactionReference"
                  placeholder="Enter the transaction reference"
                  required
                />
                {errors.transactionReference && (
                  <small className="field-error">{errors.transactionReference}</small>
                )}
              </label>
              <label>
                <span>Amount Actually Transferred ({selected.settlementCurrency})</span>
                <input
                  name="amountTransferred"
                  type="number"
                  min="0"
                  step="any"
                  defaultValue={selected.requiredAmount}
                  required
                />
                {errors.amountTransferred && (
                  <small className="field-error">{errors.amountTransferred}</small>
                )}
              </label>
              <label>
                <span>Payment Date</span>
                <input
                  name="paymentDate"
                  type="date"
                  max={new Date().toISOString().slice(0, 10)}
                  required
                />
                {errors.paymentDate && <small className="field-error">{errors.paymentDate}</small>}
              </label>
              <label className="payment-field-wide">
                <span>Additional Notes</span>
                <textarea
                  name="notes"
                  rows={4}
                  placeholder="Optional details for our verification team"
                />
              </label>
            </div>
            <div className="proof-section">
              <div className="payment-section-heading">
                <span>Required Proof</span>
                <h2>Upload Payment Screenshot</h2>
                <p>
                  Upload a clear screenshot showing the payment amount, date, and transaction
                  reference.
                </p>
              </div>
              <label
                className={`proof-dropzone ${preview ? 'has-preview' : ''}`}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event: DragEvent<HTMLLabelElement>) => {
                  event.preventDefault()
                  chooseProof(event.dataTransfer.files[0])
                }}
              >
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={(event) => chooseProof(event.target.files?.[0])}
                />
                {preview ? (
                  <Image
                    src={preview}
                    alt="Selected payment screenshot preview"
                    width={560}
                    height={360}
                    unoptimized
                  />
                ) : (
                  <div>
                    <i>↑</i>
                    <b>Click to Upload</b>
                    <span>or drag and drop · JPG, PNG or WebP · Max 5 MB</span>
                  </div>
                )}
              </label>
              {preview && (
                <div className="proof-actions">
                  <label>
                    Replace
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) => chooseProof(event.target.files?.[0])}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      URL.revokeObjectURL(preview)
                      setPreview('')
                      setProof(null)
                    }}
                  >
                    Remove
                  </button>
                </div>
              )}
              {errors.proof && <small className="field-error">{errors.proof}</small>}
            </div>
            <div className="security-note">
              Never submit banking passwords, card PINs, CVV codes, OTP codes, Binance passwords,
              recovery phrases, or private keys.
            </div>
            {errors.form && <p className="form-message error">{errors.form}</p>}
            <button className="button button-dark payment-submit" disabled={submitting}>
              {submitting ? 'Saving Submission…' : 'Submit Payment for Verification →'}
            </button>
          </form>
          <OrderSummary order={order} />
        </div>
      )}
    </main>
  )
}

export function PaymentSuccessFlow() {
  const [order, setOrder] = useState<
    (Order & { paymentMethod: string; submissionDate: string }) | null
  >(null)
  useEffect(() => {
    try {
      setOrder(JSON.parse(window.sessionStorage.getItem('weber-payment-confirmation') ?? 'null'))
    } catch {
      setOrder(null)
    }
  }, [])
  const whatsapp = useMemo(() => {
    if (!order) return 'https://wa.me/923098367805'
    const products = order.lines.map((line) => `${line.productName} × ${line.quantity}`).join(', ')
    const message = `WEBER STORE — NEW PAYMENT SUBMISSION\n\nOrder ID: ${order.orderReference}\nCustomer: ${order.customerName}\nProducts: ${products}\nTotal: ${money(order.finalTotal, order.currency)}\nPayment Method: ${order.paymentMethod.replaceAll('_', ' ')}\nStatus: Pending Payment Verification\n\nPlease review the payment in the Weber Store admin dashboard.`
    return `https://wa.me/923098367805?text=${encodeURIComponent(message)}`
  }, [order])
  if (!order)
    return (
      <main className="inner-page page-shell payment-page">
        <div className="payment-empty">
          <h1>Confirmation unavailable.</h1>
          <p>Use Track Order with your order ID and email address for the latest status.</p>
          <a className="button button-dark" href="/track-order">
            Track Order
          </a>
        </div>
      </main>
    )
  return (
    <main className="inner-page page-shell payment-page">
      <div className="payment-success">
        <span className="success-mark">✓</span>
        <span className="eyebrow">Submission saved</span>
        <h1>Payment Details Submitted Successfully!</h1>
        <p>
          Thank you for choosing Weber Store. Your payment information and screenshot have been
          submitted for verification. Our team will review your transaction and update your order
          status after confirming the payment.
        </p>
        <Progress active="verification" />
        <div className="success-details">
          <div>
            <span>Order ID</span>
            <b>{order.orderReference}</b>
          </div>
          <div>
            <span>Customer</span>
            <b>{order.customerName}</b>
          </div>
          <div>
            <span>Total Amount</span>
            <b>{money(order.finalTotal, order.currency)}</b>
          </div>
          <div>
            <span>Payment Method</span>
            <b>{order.paymentMethod.replaceAll('_', ' ')}</b>
          </div>
          <div>
            <span>Submission Date</span>
            <b>{new Date(order.submissionDate).toLocaleString()}</b>
          </div>
          <div>
            <span>Current Status</span>
            <b className="pending-status">{statusLabel(order.status)}</b>
          </div>
        </div>
        <div className="success-products">
          <span>Purchased Products</span>
          {order.lines.map((line) => (
            <p key={line.productId}>
              {line.productName} — {line.duration} × {line.quantity}
            </p>
          ))}
        </div>
        <div className="success-actions">
          <a className="button button-dark" href="/catalogue">
            Back to Catalogue
          </a>
          <a className="button button-outline" href={whatsapp} target="_blank" rel="noreferrer">
            Notify Weber Store on WhatsApp
          </a>
        </div>
        <small>WhatsApp opens a prefilled message. It does not claim automatic delivery.</small>
      </div>
    </main>
  )
}
