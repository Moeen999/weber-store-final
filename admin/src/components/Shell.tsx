import type { ReactNode } from 'react'
import type { Admin } from '../types'
import { initialsOf } from './ui'

export type View = 'orders' | 'inventory'

const VIEWS: { id: View; label: string }[] = [
  { id: 'orders', label: 'Orders' },
  { id: 'inventory', label: 'Inventory' },
]

export default function Shell({
  admin,
  view,
  paymentsToVerify,
  onNavigate,
  onSignOut,
  children,
}: {
  admin: Admin
  view: View
  paymentsToVerify: number
  onNavigate: (view: View) => void
  onSignOut: () => void
  children: ReactNode
}) {
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="wordmark">
            WEBER<span>STORE</span>
          </span>
          <span className="brand-sub">Admin</span>
        </div>

        <nav className="nav" aria-label="Admin sections">
          {VIEWS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item${view === item.id ? ' is-active' : ''}`}
              aria-current={view === item.id ? 'page' : undefined}
              onClick={() => onNavigate(item.id)}
            >
              <span>{item.label}</span>
              {item.id === 'orders' && paymentsToVerify > 0 ? (
                <span className="nav-badge" aria-label={`${paymentsToVerify} payments to verify`}>
                  {paymentsToVerify}
                </span>
              ) : null}
            </button>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="admin-chip" title={admin.email}>
            <span className="avatar" aria-hidden="true">
              {initialsOf(admin.name, admin.email)}
            </span>
            <span className="admin-text">
              <strong>{admin.name}</strong>
              <span>{admin.email}</span>
            </span>
          </div>
          <button type="button" className="button button-outline button-block" onClick={onSignOut}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="content">{children}</main>
    </div>
  )
}
