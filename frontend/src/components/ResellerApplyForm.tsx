'use client'

import { FormEvent, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { readJsonResponse } from '@/lib/read-json-response'

const categories = [
  'AI & Development',
  'Career & Professional',
  'Design & Creative',
  'Entertainment',
  'Gaming',
  'Marketing',
  'Office & Productivity',
  'Privacy & Security',
  'Social Media',
  'Streaming',
  'Utilities',
  'Video Editing',
  'VPN',
  'Writing & Research',
]

export function ResellerApplyForm() {
  const router = useRouter()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState<{ resellerId: string } | null>(null)
  const [socialMediaLinks, setSocialMediaLinks] = useState([''])
  const [duplicateEmail, setDuplicateEmail] = useState(false)

  useEffect(() => {
    if (!success) return
    const timeout = window.setTimeout(() => {
      router.replace('/catalogue')
      router.refresh()
    }, 1800)
    return () => window.clearTimeout(timeout)
  }, [router, success])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setErrors({})
    setMessage('')
    setDuplicateEmail(false)
    try {
      const form = new FormData(event.currentTarget)
      const data = Object.fromEntries(form.entries()) as Record<string, unknown>
      data.productsInterested = form.getAll('productsInterested')
      data.socialMediaLinks = socialMediaLinks
      data.termsAccepted = form.get('termsAccepted') === 'on'
      const response = await fetch('/api/reseller/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const result = (await readJsonResponse<Record<string, any>>(response)) ?? {}
      if (!response.ok) {
        setErrors(result.errors ?? {})
        setMessage(result.message ?? 'We could not create your account. Please try again.')
        setDuplicateEmail(response.status === 409)
        return
      }
      setSuccess({ resellerId: String(result.resellerId) })
    } catch {
      setMessage('We could not reach the registration service. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <div className="reseller-success">
        <h1>Reseller Account Created Successfully!</h1>
        <p>
          Welcome to Weber Store! Your reseller account is active. Explore our catalogue and enjoy
          automatic reseller pricing on eligible bulk purchases.
        </p>
        <div className="reseller-created-details">
          <strong>Your Reseller ID: {success.resellerId}</strong>
          <span>Account Status: Active</span>
        </div>
        <Link className="button button-dark" href="/catalogue">
          Continue to Catalogue
        </Link>
      </div>
    )
  }

  return (
    <form className="reseller-form" onSubmit={submit} noValidate>
      <div className="reseller-form-grid">
        <Field name="fullName" label="Full Name" error={errors.fullName} />
        <Field name="businessName" label="Business Name" error={errors.businessName} />
        <Field name="email" type="email" label="Business Email" error={errors.email} />
        <Field
          name="phoneNumber"
          type="tel"
          label="Phone Number"
          placeholder="+92 300 0000000"
          error={errors.phoneNumber}
        />
        <Field
          name="whatsappNumber"
          type="tel"
          label="WhatsApp Number"
          placeholder="+92 300 0000000"
          error={errors.whatsappNumber}
        />
        <Field name="country" label="Country" error={errors.country} />
        <Field
          name="website"
          label="Business Website URL"
          placeholder="example.com"
          optional
          error={errors.website}
        />
        <Field
          name="password"
          type="password"
          label="Password"
          hint="8+ characters, uppercase, lowercase and a number"
          error={errors.password}
        />
        <Field
          name="confirmPassword"
          type="password"
          label="Confirm Password"
          error={errors.confirmPassword}
        />
        <label>
          <span>Business Type</span>
          <select name="businessType" defaultValue="">
            <option value="" disabled>
              Select business type
            </option>
            {[
              'Digital Products Reseller',
              'Online Store Owner',
              'Freelancer',
              'Agency',
              'Other',
            ].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
          {errors.businessType && <small className="field-error">{errors.businessType}</small>}
        </label>
        <label>
          <span>Expected Monthly Order Volume</span>
          <select name="expectedMonthlyVolume" defaultValue="">
            <option value="" disabled>
              Select expected volume
            </option>
            {['5–20 units', '21–50 units', '51–100 units', '100+ units'].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
          {errors.expectedMonthlyVolume && (
            <small className="field-error">{errors.expectedMonthlyVolume}</small>
          )}
        </label>
      </div>
      <fieldset className="social-links-fieldset">
        <legend>
          Social Media Links <small>Optional</small>
        </legend>
        <div className="social-link-list">
          {socialMediaLinks.map((link, index) => (
            <div className="social-link-row" key={index}>
              <input
                type="text"
                inputMode="url"
                value={link}
                placeholder="instagram.com/username"
                aria-label={`Social media link ${index + 1}`}
                onChange={(event) =>
                  setSocialMediaLinks((current) =>
                    current.map((value, itemIndex) =>
                      itemIndex === index ? event.target.value : value,
                    ),
                  )
                }
              />
              {socialMediaLinks.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setSocialMediaLinks((current) =>
                      current.filter((_, itemIndex) => itemIndex !== index),
                    )
                  }
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>
        <button
          type="button"
          className="add-social-link"
          onClick={() => setSocialMediaLinks((current) => [...current, ''])}
        >
          + Add Another Social Media Link
        </button>
        {errors.socialMediaLinks && (
          <small className="field-error">{errors.socialMediaLinks}</small>
        )}
      </fieldset>
      <fieldset>
        <legend>Products Interested In</legend>
        <div className="category-checks">
          {categories.map((category) => (
            <label key={category}>
              <input type="checkbox" name="productsInterested" value={category} />
              <span>{category}</span>
            </label>
          ))}
        </div>
        {errors.productsInterested && (
          <small className="field-error">{errors.productsInterested}</small>
        )}
      </fieldset>
      <label>
        <span>
          Additional Information <small>Optional</small>
        </span>
        <textarea
          name="additionalInformation"
          rows={4}
          placeholder="Tell us about your business and customers."
        />
      </label>
      <label className="terms-check">
        <input type="checkbox" name="termsAccepted" />
        <span>I agree to the Weber Store Reseller Terms &amp; Conditions.</span>
      </label>
      {errors.termsAccepted && <small className="field-error">{errors.termsAccepted}</small>}
      {message && <p className="form-message form-error">{message}</p>}
      {duplicateEmail && (
        <p className="duplicate-login-link">
          <Link href="/reseller/login">Log in to your existing account</Link>
        </p>
      )}
      <button className="button button-dark reseller-submit" disabled={submitting}>
        {submitting ? 'Creating Account…' : 'Create Reseller Account →'}
      </button>
      <p className="reseller-switch-link reseller-switch-link-bottom">
        Already have a reseller account? <Link href="/reseller/login">Login here</Link>
      </p>
    </form>
  )
}

function Field({
  name,
  label,
  type = 'text',
  optional,
  placeholder,
  hint,
  error,
}: {
  name: string
  label: string
  type?: string
  optional?: boolean
  placeholder?: string
  hint?: string
  error?: string
}) {
  return (
    <label>
      <span>
        {label} {optional && <small>Optional</small>}
      </span>
      <input name={name} type={type} placeholder={placeholder} />
      {hint && <small>{hint}</small>}
      {error && <small className="field-error">{error}</small>}
    </label>
  )
}
