import 'server-only'

import type { Payload } from 'payload'
import {
  type EmailAttemptEvent,
  type EmailMessage,
  ResellerEmailError,
  getResellerAdminEmail,
  sendResellerEmail,
} from '@/lib/reseller-email'

export type EmailNotificationType =
  | 'reseller_registration'
  | 'reseller_login'
  | 'customer_review'
  | 'admin_test'

type QueueEmailNotificationInput = {
  notificationKey: string
  notificationType: EmailNotificationType
  message: EmailMessage
  reseller?: string
  review?: string
  resellerId?: string | null
}

const emailContext = { emailSystem: true }

export async function queueEmailNotification(payload: Payload, input: QueueEmailNotificationInput) {
  const existing = await payload.find({
    collection: 'email-notifications',
    where: { notificationKey: { equals: input.notificationKey } },
    limit: 1,
    depth: 0,
    context: emailContext,
    overrideAccess: false,
  })
  if (existing.docs[0]) return existing.docs[0]

  return payload.create({
    collection: 'email-notifications',
    data: {
      notificationKey: input.notificationKey,
      notificationType: input.notificationType,
      reseller: input.reseller,
      review: input.review,
      resellerId: input.resellerId || undefined,
      recipient: Array.isArray(input.message.to) ? input.message.to[0] : input.message.to,
      provider: 'Resend',
      subject: input.message.subject,
      status: 'queued',
      retryCount: 0,
      maxRetries: 3,
      queuedAt: new Date().toISOString(),
      message: {
        to: input.message.to,
        subject: input.message.subject,
        html: input.message.html,
        purpose: input.message.purpose,
        idempotencyKey: input.message.idempotencyKey,
      },
    },
    context: emailContext,
    overrideAccess: false,
  })
}

const updateAttempt = async (payload: Payload, id: string | number, event: EmailAttemptEvent) => {
  const now = new Date().toISOString()
  await payload.update({
    collection: 'email-notifications',
    id,
    data: {
      status:
        event.phase === 'accepted'
          ? 'accepted'
          : event.phase === 'retrying'
            ? 'retrying'
            : event.phase === 'sending'
              ? 'sending'
              : 'retrying',
      retryCount: event.attempt,
      lastAttemptAt: now,
      providerMessageId: event.messageId,
      providerResponse: event.status != null ? `HTTP ${event.status}` : undefined,
      errorCategory: event.code,
      ...(event.phase === 'accepted'
        ? {
            acceptedAt: now,
            errorCategory: null,
            errorMessage: null,
          }
        : {}),
    },
    context: emailContext,
    overrideAccess: false,
  })
}

export async function processEmailNotification(payload: Payload, notificationId: string | number) {
  const notification = await payload.findByID({
    collection: 'email-notifications',
    id: notificationId,
    depth: 0,
    context: emailContext,
    overrideAccess: false,
  })
  if (notification.status === 'accepted' || notification.status === 'delivered') {
    return {
      status: notification.status,
      messageId: notification.providerMessageId || undefined,
      attempts: notification.retryCount,
    }
  }

  const stored = notification.message as {
    to: string | string[]
    subject: string
    html: string
    purpose?: string
    idempotencyKey?: string
  }
  try {
    const accepted = await sendResellerEmail({
      ...stored,
      onAttempt: (event) => updateAttempt(payload, notification.id, event),
    })
    return {
      status: 'accepted' as const,
      messageId: accepted.id,
      attempts: accepted.attempts,
    }
  } catch (error) {
    const emailError =
      error instanceof ResellerEmailError
        ? error
        : new ResellerEmailError(
            error instanceof Error ? error.message : 'Email delivery failed',
            'delivery_failed',
            0,
            1,
          )
    await payload.update({
      collection: 'email-notifications',
      id: notification.id,
      data: {
        status: 'failed',
        retryCount: emailError.attempts,
        lastAttemptAt: new Date().toISOString(),
        providerResponse: emailError.status ? `HTTP ${emailError.status}` : undefined,
        errorCategory: emailError.code,
        errorMessage: emailError.message.slice(0, 500),
      },
      context: emailContext,
      overrideAccess: false,
    })
    return {
      status: 'failed' as const,
      attempts: emailError.attempts,
      errorCategory: emailError.code,
      errorMessage: emailError.message,
    }
  }
}

const senderAddress = (value: string) => {
  const bracketed = value.match(/<([^>]+)>/)?.[1]
  return (bracketed || value).trim().toLowerCase()
}

export async function getEmailProviderDiagnostics(payload: Payload) {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.RESEND_FROM_EMAIL
  const recipient = getResellerAdminEmail()
  const latest = await payload.find({
    collection: 'email-notifications',
    sort: '-createdAt',
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const base = {
    provider: 'Resend',
    recipient,
    apiKeyConfigured: Boolean(apiKey),
    senderConfigured: Boolean(from),
    sender: from ? senderAddress(from) : null,
    senderVerified: false,
    senderStatus: from ? 'Unable to verify' : 'RESEND_FROM_EMAIL is missing',
    webhookConfigured: Boolean(process.env.RESEND_WEBHOOK_SECRET),
    latest: latest.docs[0]
      ? {
          type: latest.docs[0].notificationType,
          status: latest.docs[0].status,
          attemptedAt: latest.docs[0].lastAttemptAt,
          providerResponse: latest.docs[0].providerResponse,
          messageId: latest.docs[0].providerMessageId,
          errorCategory: latest.docs[0].errorCategory,
          retryCount: latest.docs[0].retryCount,
        }
      : null,
  }
  if (!apiKey || !from) return base

  const domain = senderAddress(from).split('@')[1]
  try {
    const response = await fetch('https://api.resend.com/domains', {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(10_000),
      cache: 'no-store',
    })
    const body = (await response.json().catch(() => ({}))) as {
      data?: Array<{ name?: string; status?: string }>
      message?: string
    }
    if (!response.ok) {
      return {
        ...base,
        senderStatus: body.message || `Resend domain lookup returned HTTP ${response.status}`,
      }
    }
    const senderDomain = body.data?.find((entry) => entry.name === domain)
    return {
      ...base,
      senderVerified: senderDomain?.status === 'verified',
      senderStatus: senderDomain
        ? `Domain status: ${senderDomain.status || 'unknown'}`
        : `Sender domain ${domain || 'unknown'} is not present in this Resend account`,
    }
  } catch (error) {
    return {
      ...base,
      senderStatus:
        error instanceof Error
          ? `Resend configuration check failed: ${error.message}`
          : 'Resend configuration check failed',
    }
  }
}
