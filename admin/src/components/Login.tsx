import { useState, type FormEvent } from 'react'
import { api, messageOf } from '../api'
import type { Admin } from '../types'
import { Spinner } from './ui'

export default function Login({ onSignedIn }: { onSignedIn: (admin: Admin) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    setError('')
    setBusy(true)
    try {
      const result = await api.login({ email: email.trim(), password, remember })
      onSignedIn(result.admin)
    } catch (caught) {
      setError(messageOf(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="login">
      <section className="login-card">
        <div className="login-brand">
          <span className="wordmark">
            WEBER<span>STORE</span>
          </span>
          <span className="eyebrow">Admin portal</span>
        </div>
        <h1>Sign in.</h1>
        <p className="login-sub">
          Manage the store&rsquo;s products and orders. Accounts are created by the store&rsquo;s developer —
          there is no sign-up.
        </p>

        <form onSubmit={submit} noValidate>
          <div className="field">
            <label className="field-label" htmlFor="login-email">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              name="email"
              autoComplete="username"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoFocus
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="login-password">
              Password
            </label>
            <span className="input-with-action">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                placeholder="Your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button
                type="button"
                className="input-action"
                onClick={() => setShowPassword((shown) => !shown)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </span>
          </div>

          {error && <p className="error-note" role="alert">{error}</p>}

          <button type="submit" className="button button-dark button-block" disabled={busy}>
            {busy ? <Spinner label="Signing in" /> : null}
            {busy ? 'Signing in…' : 'Sign in'}
          </button>

          <label className="check">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
            />
            <span>Keep me signed in for 30 days</span>
          </label>
        </form>
      </section>
      <p className="login-foot">Weber Store · It&rsquo;s a Game of Trust</p>
    </main>
  )
}
