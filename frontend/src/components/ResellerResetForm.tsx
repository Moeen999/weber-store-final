'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { readJsonResponse } from '@/lib/read-json-response'

export function ResellerResetForm() {
  const token = useSearchParams().get('token') ?? ''
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password') ?? '')
    if (password !== form.get('confirmPassword')) {
      setMessage('Passwords do not match.')
      return
    }
    const response = await fetch('/api/reseller/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, password }),
    })
    const result = (await readJsonResponse<Record<string, any>>(response)) ?? {}
    setSuccess(response.ok)
    setMessage(response.ok ? 'Your password has been reset successfully.' : result.message)
  }

  return (
    <form className="reseller-form reseller-login-form" onSubmit={submit}>
      <label>
        <span>New Password</span>
        <input name="password" type="password" required />
      </label>
      <label>
        <span>Confirm New Password</span>
        <input name="confirmPassword" type="password" required />
      </label>
      {message && <p className={`form-message ${success ? '' : 'form-error'}`}>{message}</p>}
      {!success && (
        <button className="button button-dark" disabled={!token}>
          Reset Password
        </button>
      )}
      {success && (
        <Link className="button button-dark" href="/reseller/login">
          Return to Login
        </Link>
      )}
    </form>
  )
}
