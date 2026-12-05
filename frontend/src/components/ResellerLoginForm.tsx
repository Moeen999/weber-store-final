'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { readJsonResponse } from '@/lib/read-json-response'

export function ResellerLoginForm() {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [forgot, setForgot] = useState(false)
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setMessage('')
    const form = new FormData(event.currentTarget)
    const response = await fetch('/api/reseller/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: form.get('email'),
        password: form.get('password'),
        remember: form.get('remember') === 'on',
      }),
    })
    const result = (await readJsonResponse<Record<string, any>>(response)) ?? {}
    setSubmitting(false)
    if (!response.ok) {
      setMessage(result.message)
      return
    }
    router.push('/catalogue')
    router.refresh()
  }

  async function requestReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const response = await fetch('/api/reseller/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: form.get('email') }),
    })
    const result = (await readJsonResponse<Record<string, any>>(response)) ?? {}
    setMessage(result.message ?? 'The password reset service is temporarily unavailable.')
  }

  if (forgot)
    return (
      <form className="reseller-form reseller-login-form" onSubmit={requestReset}>
        <label>
          <span>Email Address</span>
          <input name="email" type="email" required />
        </label>
        {message && <p className="form-message">{message}</p>}
        <button className="button button-dark">Send Reset Link</button>
        <button
          type="button"
          className="form-link"
          onClick={() => {
            setForgot(false)
            setMessage('')
          }}
        >
          Back to Login
        </button>
      </form>
    )

  return (
    <form className="reseller-form reseller-login-form" onSubmit={login}>
      <label>
        <span>Email Address</span>
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        <span>Password</span>
        <div className="password-field">
          <input
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
          />
          <button type="button" onClick={() => setShowPassword((value) => !value)}>
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>
      </label>
      <div className="login-options">
        <label>
          <input type="checkbox" name="remember" />
          <span>Remember Me</span>
        </label>
        <button type="button" onClick={() => setForgot(true)}>
          Forgot Password?
        </button>
      </div>
      {message && <p className="form-message form-error">{message}</p>}
      <button className="button button-dark" disabled={submitting}>
        {submitting ? 'Logging In…' : 'Login to Reseller Account →'}
      </button>
      <p className="login-apply">
        New to Weber Store? <Link href="/reseller/apply">Create a Reseller Account</Link>
      </p>
    </form>
  )
}
