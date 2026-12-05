'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { readJsonResponse } from '@/lib/read-json-response'

type User = {
  fullName: string
  businessName: string
  email: string
  resellerId: string
  whatsappNumber: string
  country: string
  website?: string | null
}
type Order = {
  id: string | number
  orderReference: string
  currency: 'USD' | 'PKR'
  finalTotal: number
  discountAmount: number
  orderStatus: string
  createdAt: string
  lines?: {
    id?: string | number
    productId: number
    productName: string
    variant: string
    quantity: number
  }[]
}

export function ResellerAccount({ user }: { user: User }) {
  const [orders, setOrders] = useState<Order[]>([])
  const [profile, setProfile] = useState(user)
  const [profileMessage, setProfileMessage] = useState('')
  useEffect(() => {
    fetch('/api/reseller/orders')
      .then((response) => readJsonResponse<Record<string, any>>(response))
      .then((data) => setOrders(data?.orders ?? []))
      .catch(() => setOrders([]))
  }, [])
  const money = (value: number, currency: string) =>
    currency === 'PKR'
      ? `Rs. ${value.toLocaleString()}`
      : `$${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
  return (
    <div className="reseller-account-page">
      <div className="account-profile-card">
        <span>Active Reseller</span>
        <h1>{user.businessName}</h1>
        <p>
          {user.fullName} · {user.email}
        </p>
        <strong>{user.resellerId}</strong>
      </div>
      <div className="account-actions" id="settings">
        <Link href="/catalogue">Browse Catalogue</Link>
        <a href="https://wa.me/923098367805" target="_blank" rel="noreferrer">
          Priority Support
        </a>
        <button
          onClick={async () => {
            await fetch('/api/reseller/logout', { method: 'POST' })
            window.location.href = '/'
          }}
        >
          Logout
        </button>
      </div>
      <form
        className="account-settings reseller-form"
        onSubmit={async (event) => {
          event.preventDefault()
          const data = Object.fromEntries(new FormData(event.currentTarget).entries())
          const response = await fetch('/api/reseller/me', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          })
          const result = (await readJsonResponse<Record<string, any>>(response)) ?? {}
          setProfileMessage(response.ok ? 'Profile updated successfully.' : result.message)
          if (response.ok) setProfile((current) => ({ ...current, ...result.user }))
        }}
      >
        <div className="account-settings-head">
          <span>Account Settings</span>
          <h2>Manage your reseller profile</h2>
        </div>
        <div className="reseller-form-grid">
          <label>
            <span>Full Name</span>
            <input name="fullName" defaultValue={profile.fullName} required />
          </label>
          <label>
            <span>Business Name</span>
            <input name="businessName" defaultValue={profile.businessName} required />
          </label>
          <label>
            <span>WhatsApp Number</span>
            <input name="whatsappNumber" defaultValue={profile.whatsappNumber} required />
          </label>
          <label>
            <span>Country</span>
            <input name="country" defaultValue={profile.country} required />
          </label>
          <label>
            <span>Website or Social Link</span>
            <input name="website" defaultValue={profile.website ?? ''} />
          </label>
          <label>
            <span>Email Address</span>
            <input value={profile.email} disabled readOnly />
          </label>
        </div>
        {profileMessage && <p className="form-message">{profileMessage}</p>}
        <button className="button button-dark">Save Profile</button>
      </form>
      <section className="account-orders" id="orders">
        <div>
          <span>Order History</span>
          <h2>Your reseller orders</h2>
        </div>
        {orders.length ? (
          orders.map((order) => (
            <article key={order.id}>
              <div>
                <strong>{order.orderReference}</strong>
                <small>
                  {new Date(order.createdAt).toLocaleDateString()} · {order.orderStatus}
                </small>
              </div>
              <div className="order-lines">
                {order.lines?.map((line) => (
                  <span key={line.id ?? `${line.productId}-${line.variant}`}>
                    {line.productName} — {line.variant} × {line.quantity}
                  </span>
                ))}
              </div>
              <div>
                <small>Discount {money(order.discountAmount, order.currency)}</small>
                <strong>{money(order.finalTotal, order.currency)}</strong>
              </div>
            </article>
          ))
        ) : (
          <div className="account-empty">
            <p>No reseller orders yet.</p>
            <Link href="/catalogue">Start browsing</Link>
          </div>
        )}
      </section>
      <section className="account-reorders" id="reorders">
        <span>Quick Reorders</span>
        <p>
          Open a previous product in the catalogue and add your preferred quantity again with active
          reseller pricing.
        </p>
        <Link className="button button-dark" href="/catalogue">
          Open Catalogue
        </Link>
      </section>
    </div>
  )
}
