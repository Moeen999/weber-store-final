const ADMIN_EMAIL = process.env.RESELLER_ADMIN_EMAIL || 'weberzstore@gmail.com'

export type EmailAttemptEvent = {
  phase: 'sending' | 'retrying' | 'accepted' | 'failed'
  attempt: number
  status?: number
  code?: string
  messageId?: string
}

export type EmailMessage = {
  to: string | string[]
  subject: string
  html: string
  purpose?: string
  idempotencyKey?: string
  onAttempt?: (event: EmailAttemptEvent) => Promise<void> | void
}

type ResendResponse = {
  id?: string
  code?: string
  name?: string
  message?: string
}

export class ResellerEmailError extends Error {
  code: string
  status: number
  attempts: number

  constructor(message: string, code: string, status = 0, attempts = 0) {
    super(message)
    this.name = 'ResellerEmailError'
    this.code = code
    this.status = status
    this.attempts = attempts
  }
}

const recipientDomain = (to: string | string[]) => {
  const address = Array.isArray(to) ? to[0] : to
  return address?.split('@')[1]?.toLowerCase() ?? 'invalid'
}

const escapeHtml = (value: unknown) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

const shell = (content: string) => `
<!doctype html>
<html><body style="margin:0;background:#f8f9fa;color:#171717;font-family:Arial,sans-serif">
  <div style="max-width:620px;margin:0 auto;padding:40px 20px">
    <div style="background:#fff;border:1px solid #e4e5e7;border-radius:14px;padding:34px">
      <div style="font-weight:800;letter-spacing:-.04em;font-size:20px;margin-bottom:26px">WEBER STORE</div>
      ${content}
      <p style="margin:28px 0 0;color:#737373;line-height:1.65">Best regards,<br>Weber Store Team</p>
    </div>
  </div>
</body></html>`

export async function sendResellerEmail(message: EmailMessage) {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.RESEND_FROM_EMAIL
  const missingVariables = [!apiKey && 'RESEND_API_KEY', !from && 'RESEND_FROM_EMAIL'].filter(
    Boolean,
  )
  if (missingVariables.length) {
    console.error('[reseller-email]', {
      event: 'configuration_error',
      missingVariables,
    })
    throw new ResellerEmailError('Email delivery is not configured', 'configuration_missing')
  }

  const { purpose = 'transactional', idempotencyKey, onAttempt, ...providerMessage } = message
  const notifyAttempt = async (event: EmailAttemptEvent) => {
    try {
      await onAttempt?.(event)
    } catch (error) {
      console.error('[reseller-email]', {
        event: 'attempt_log_failed',
        purpose,
        attempt: event.attempt,
        error: error instanceof Error ? error.message : 'Unknown logging error',
      })
    }
  }
  console.info('[reseller-email]', {
    event: 'send_attempt',
    purpose,
    recipientDomain: recipientDomain(message.to),
    senderConfigured: true,
  })

  let lastError = new ResellerEmailError('Email delivery failed', 'delivery_failed')
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await notifyAttempt({
      phase: attempt === 0 ? 'sending' : 'retrying',
      attempt: attempt + 1,
    })
    let response: Response
    try {
      response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
        },
        body: JSON.stringify({ from, ...providerMessage }),
      })
    } catch {
      lastError = new ResellerEmailError(
        'The email provider could not be reached',
        'provider_unreachable',
        0,
        attempt + 1,
      )
      console.warn('[reseller-email]', {
        event: 'provider_error',
        purpose,
        attempt: attempt + 1,
        code: lastError.code,
      })
      await notifyAttempt({
        phase: 'failed',
        attempt: attempt + 1,
        code: lastError.code,
      })
      await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** attempt))
      continue
    }

    const responseText = await response.text()
    let providerResult: ResendResponse = {}
    try {
      providerResult = responseText ? (JSON.parse(responseText) as ResendResponse) : {}
    } catch {
      providerResult = {}
    }
    if (response.ok && providerResult.id) {
      console.info('[reseller-email]', {
        event: 'provider_accepted',
        purpose,
        status: response.status,
        messageId: providerResult.id,
      })
      await notifyAttempt({
        phase: 'accepted',
        attempt: attempt + 1,
        status: response.status,
        messageId: providerResult.id,
      })
      return { id: providerResult.id, attempts: attempt + 1 }
    }

    const providerMessageText = providerResult.message ?? ''
    const senderRestriction =
      /verify a domain|testing emails|only send.*your own email|domain.*not verified/i.test(
        providerMessageText,
      )
    const providerCode = senderRestriction
      ? 'sender_domain_not_verified'
      : (providerResult.code ?? providerResult.name ?? `http_${response.status}`)
    lastError = new ResellerEmailError(
      providerMessageText || `Email provider returned ${response.status}`,
      providerCode,
      response.status,
      attempt + 1,
    )
    console.warn('[reseller-email]', {
      event: 'provider_rejected',
      purpose,
      attempt: attempt + 1,
      status: response.status,
      code: providerCode,
      senderRestriction,
      requestId: response.headers.get('x-request-id') ?? undefined,
    })
    await notifyAttempt({
      phase: 'failed',
      attempt: attempt + 1,
      status: response.status,
      code: providerCode,
    })
    if (response.status < 500 && response.status !== 429) break
    await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** attempt))
  }
  throw lastError
}

export type AdminResellerRegistration = {
  resellerId: string
  fullName: string
  businessName: string
  email: string
  phoneNumber: string
  whatsappNumber: string
  country: string
  website?: string | null
  socialMediaLinks?: Array<{ url?: string | null }> | null
  businessType: string
  expectedMonthlyVolume: string
  productsInterested?: string[] | null
  additionalInformation?: string | null
  termsAccepted: boolean
  registeredAt: string
}

export const getResellerAdminEmail = () => ADMIN_EMAIL

export const buildNewResellerRegistrationEmail = (reseller: AdminResellerRegistration) => {
  const accountDetails = [
    ['Reseller ID', reseller.resellerId],
    ['Full Name', reseller.fullName],
    ['Email', reseller.email],
    ['Username', reseller.email],
    ['Phone Number', reseller.phoneNumber],
    ['WhatsApp Number', reseller.whatsappNumber],
    ['Registration Date', new Date(reseller.registeredAt).toLocaleString('en-US')],
    ['Account Status', 'Active'],
  ]
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px 12px;color:#737373">${label}</td><td style="padding:8px 12px;font-weight:600">${escapeHtml(value)}</td></tr>`,
    )
    .join('')
  const businessDetails = [
    ['Business Name', reseller.businessName],
    ['Business Type', reseller.businessType],
    ['Country', reseller.country],
    ['Business Website URL', reseller.website || '—'],
    [
      'Social Media Links',
      reseller.socialMediaLinks
        ?.map((link) => link.url)
        .filter(Boolean)
        .join(', ') || '—',
    ],
    ['Expected Monthly Order Volume', reseller.expectedMonthlyVolume],
    [
      'Products Interested In',
      Array.isArray(reseller.productsInterested) ? reseller.productsInterested.join(', ') : '—',
    ],
    ['Additional Information', reseller.additionalInformation || '—'],
  ]
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px 12px;color:#737373">${label}</td><td style="padding:8px 12px;font-weight:600">${escapeHtml(value)}</td></tr>`,
    )
    .join('')
  const activationDetails = [
    ['Account Created', 'Yes'],
    ['Account Activated', 'Yes'],
    ['Admin Approval Required', 'No'],
    ['Catalogue Access', 'Enabled'],
    ['Reseller Discount', 'Enabled for qualifying quantities'],
    ['Reseller Terms Accepted', reseller.termsAccepted ? 'Yes' : 'No'],
  ]
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px 12px;color:#737373">${label}</td><td style="padding:8px 12px;font-weight:600">${escapeHtml(value)}</td></tr>`,
    )
    .join('')

  return {
    to: ADMIN_EMAIL,
    purpose: 'new_reseller_registration',
    idempotencyKey: `reseller-registration-${reseller.resellerId}`,
    subject: `New Reseller Registered — Weber Store — ${reseller.resellerId}`,
    html: shell(`
      <h1 style="font-size:20px;margin:0 0 16px">WEBER STORE — NEW RESELLER REGISTRATION</h1>
      <p style="line-height:1.65">A new reseller has successfully registered.</p>
      <h2 style="font-size:17px;margin:24px 0 12px">Reseller Account Details</h2>
      <table style="width:100%;border-collapse:collapse">${accountDetails}</table>
      <h2 style="font-size:17px;margin:24px 0 12px">Business Details</h2>
      <table style="width:100%;border-collapse:collapse">${businessDetails}</table>
      <h2 style="font-size:17px;margin:24px 0 12px">Account Information</h2>
      <table style="width:100%;border-collapse:collapse">${activationDetails}</table>
      <p style="line-height:1.65;margin-top:24px;padding:16px;background:#f1f2f3">A new reseller has successfully created an account on Weber Store. Their account is active and they can now access the catalogue and purchase products with eligible reseller discounts.</p>
      <p style="margin-top:24px;color:#737373;font-weight:700">END OF NOTIFICATION</p>
    `),
  } satisfies EmailMessage
}

export const sendNewResellerRegistrationToAdmin = (reseller: AdminResellerRegistration) =>
  sendResellerEmail(buildNewResellerRegistrationEmail(reseller))

export const sendAccountStatusEmail = (to: string, status: string, resellerId?: string | null) => {
  const active = status !== 'suspended'
  const subject = active
    ? 'Your Weber Store Reseller Account Is Active'
    : 'Your Weber Store Reseller Account Is Suspended'
  const body = active
    ? `<p style="line-height:1.65">Your Weber Store reseller account is active.</p>
       <p style="line-height:1.65">Reseller ID: <strong>${escapeHtml(resellerId)}</strong></p>
       <p style="line-height:1.65">You can log in and access automatic reseller pricing for qualifying quantities.</p>`
    : `<p style="line-height:1.65">Your Weber Store reseller account has been suspended. Please contact Weber Store support if you need assistance.</p>`
  return sendResellerEmail({ to, subject, html: shell(body) })
}

export type AdminResellerLogin = {
  resellerId: string
  fullName: string
  email: string
  loggedInAt: string
}

export const buildResellerLoginEmail = (reseller: AdminResellerLogin) => {
  const loginDate = new Date(reseller.loggedInAt)
  const details = [
    ['Reseller ID', reseller.resellerId],
    ['Reseller Name', reseller.fullName],
    ['Registered Email', reseller.email],
    ['Login Date', loginDate.toLocaleDateString('en-US')],
    ['Login Time', loginDate.toLocaleTimeString('en-US')],
    ['Account Status', 'Active'],
    ['Destination', 'Weber Store Catalogue'],
  ]
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px 12px;color:#737373">${label}</td><td style="padding:8px 12px;font-weight:600">${escapeHtml(value)}</td></tr>`,
    )
    .join('')

  return {
    to: ADMIN_EMAIL,
    purpose: 'reseller_login',
    idempotencyKey: `reseller-login-${reseller.resellerId}-${Math.floor(loginDate.getTime() / (10 * 60_000))}`,
    subject: `Reseller Login — Weber Store — ${reseller.resellerId}`,
    html: shell(`
      <h1 style="font-size:20px;margin:0 0 16px">WEBER STORE — RESELLER LOGIN NOTIFICATION</h1>
      <p style="line-height:1.65">An existing reseller has successfully logged in.</p>
      <table style="width:100%;border-collapse:collapse">${details}</table>
    `),
  } satisfies EmailMessage
}

export const sendResellerLoginToAdmin = (reseller: AdminResellerLogin) =>
  sendResellerEmail(buildResellerLoginEmail(reseller))

export const buildAdminTestEmail = () =>
  ({
    to: ADMIN_EMAIL,
    purpose: 'admin_email_test',
    idempotencyKey: `admin-email-test-${crypto.randomUUID()}`,
    subject: 'Weber Store — Email Notification Test',
    html: shell(`
    <h1 style="font-size:20px;margin:0 0 16px">WEBER STORE — EMAIL NOTIFICATION TEST</h1>
    <p style="line-height:1.65">This is a test email from Weber Store.</p>
    <p style="line-height:1.65">The reseller notification system has successfully submitted this test message to the configured email provider.</p>
  `),
  }) satisfies EmailMessage
