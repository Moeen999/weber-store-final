'use client'

import { Button, toast } from '@payloadcms/ui'
import { useCallback, useEffect, useState } from 'react'
import './EmailNotificationSettings.css'

type Diagnostics = {
  provider: string
  recipient: string
  apiKeyConfigured: boolean
  senderConfigured: boolean
  sender: string | null
  senderVerified: boolean
  senderStatus: string
  webhookConfigured: boolean
  latest: {
    type?: string | null
    status?: string | null
    attemptedAt?: string | null
    providerResponse?: string | null
    messageId?: string | null
    errorCategory?: string | null
    retryCount?: number | null
  } | null
}

export function EmailNotificationSettings() {
  const [diagnostics, setDiagnostics] = useState<Diagnostics | null>(null)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/admin/email-notifications', {
        credentials: 'include',
        cache: 'no-store',
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Unable to load email diagnostics.')
      setDiagnostics(result.diagnostics)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to load email diagnostics.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const sendTest = async () => {
    setSending(true)
    try {
      const response = await fetch('/api/admin/email-notifications', {
        method: 'POST',
        credentials: 'include',
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'The provider rejected the test email.')
      toast.success(result.message)
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'The provider rejected the test email.')
      await load()
    } finally {
      setSending(false)
    }
  }

  if (loading && !diagnostics) return <p>Loading email provider diagnostics…</p>
  if (!diagnostics) return <p>Email provider diagnostics are unavailable.</p>

  const latest = diagnostics.latest
  return (
    <section className="email-notification-settings">
      <h2>Email Notification Settings</h2>
      <p>
        This panel checks the real server-side provider. “Accepted” means Resend accepted the
        request; only a verified delivery webhook changes the status to “Delivered”.
      </p>
      <table>
        <tbody>
          {[
            ['Email Provider', diagnostics.provider],
            ['Admin Recipient', diagnostics.recipient],
            ['API Key', diagnostics.apiKeyConfigured ? 'Configured' : 'Missing'],
            ['Sender', diagnostics.sender || 'Not configured'],
            ['Sender Configuration', diagnostics.senderStatus],
            ['Sender Verified', diagnostics.senderVerified ? 'Yes' : 'No'],
            ['Delivery Webhook', diagnostics.webhookConfigured ? 'Configured' : 'Missing'],
            [
              'Last Email Attempt',
              latest?.attemptedAt ? new Date(latest.attemptedAt).toLocaleString() : 'None',
            ],
            ['Last Provider Response', latest?.providerResponse || latest?.errorCategory || 'None'],
            ['Last Delivery Status', latest?.status || 'None'],
            ['Last Provider Message ID', latest?.messageId || 'None'],
            ['Last Retry Count', String(latest?.retryCount ?? 0)],
          ].map(([label, value]) => (
            <tr key={label}>
              <th>{label}</th>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Button type="button" onClick={() => void sendTest()} disabled={sending}>
        {sending ? 'Sending Test Email…' : 'Send Test Email'}
      </Button>
    </section>
  )
}
