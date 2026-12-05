import config from '@payload-config'
import { getPayload } from 'payload'
import { Webhook } from 'svix'

type ResendWebhookEvent = {
  type?: string
  data?: {
    email_id?: string
  }
}

export async function POST(request: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET
  if (!secret) {
    return Response.json(
      { ok: false, message: 'Webhook verification is not configured.' },
      { status: 503 },
    )
  }
  const payloadText = await request.text()
  let event: ResendWebhookEvent
  try {
    new Webhook(secret).verify(payloadText, {
      'svix-id': request.headers.get('svix-id') || '',
      'svix-timestamp': request.headers.get('svix-timestamp') || '',
      'svix-signature': request.headers.get('svix-signature') || '',
    })
    event = JSON.parse(payloadText) as ResendWebhookEvent
  } catch {
    return Response.json({ ok: false, message: 'Invalid webhook signature.' }, { status: 400 })
  }

  const providerMessageId = event.data?.email_id
  if (!providerMessageId) return Response.json({ ok: true })
  const payload = await getPayload({ config })
  const existing = await payload.find({
    collection: 'email-notifications',
    where: { providerMessageId: { equals: providerMessageId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const notification = existing.docs[0]
  if (!notification) return Response.json({ ok: true })

  const failedEvents = new Set(['email.bounced', 'email.complained', 'email.failed'])
  const delivered = event.type === 'email.delivered'
  await payload.update({
    collection: 'email-notifications',
    id: notification.id,
    data: {
      ...(delivered ? { status: 'delivered', deliveredAt: new Date().toISOString() } : {}),
      ...(failedEvents.has(event.type || '')
        ? {
            status: 'failed',
            errorCategory: event.type,
            errorMessage: `Resend reported ${event.type}.`,
          }
        : {}),
      providerResponse: event.type || 'webhook_received',
    },
    overrideAccess: true,
  })
  return Response.json({ ok: true })
}
