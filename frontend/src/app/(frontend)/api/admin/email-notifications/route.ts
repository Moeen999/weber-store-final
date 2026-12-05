import config from '@payload-config'
import { randomUUID } from 'node:crypto'
import { getPayload } from 'payload'
import {
  getEmailProviderDiagnostics,
  processEmailNotification,
  queueEmailNotification,
} from '@/lib/email-notifications'
import { buildAdminTestEmail } from '@/lib/reseller-email'

const getAdminPayload = async (request: Request) => {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user || user.collection !== 'admins') return null
  return { payload, user }
}

export async function GET(request: Request) {
  const auth = await getAdminPayload(request)
  if (!auth)
    return Response.json({ ok: false, message: 'Administrator access required.' }, { status: 403 })
  return Response.json({
    ok: true,
    diagnostics: await getEmailProviderDiagnostics(auth.payload),
  })
}

export async function POST(request: Request) {
  const auth = await getAdminPayload(request)
  if (!auth)
    return Response.json({ ok: false, message: 'Administrator access required.' }, { status: 403 })

  const message = buildAdminTestEmail()
  const notification = await queueEmailNotification(auth.payload, {
    notificationKey: `admin-email-test-${randomUUID()}`,
    notificationType: 'admin_test',
    message,
  })
  const result = await processEmailNotification(auth.payload, notification.id)
  if (result.status !== 'accepted') {
    return Response.json(
      {
        ok: false,
        status: 'failed',
        message:
          result.errorMessage ||
          `The provider did not accept the message (${result.errorCategory || 'delivery_failed'}).`,
        errorCategory: result.errorCategory,
        attempts: result.attempts,
      },
      { status: 502 },
    )
  }
  return Response.json({
    ok: true,
    status: 'accepted',
    message: 'Resend accepted the test message. Inbox delivery is not confirmed yet.',
    providerMessageId: result.messageId,
    attempts: result.attempts,
  })
}
