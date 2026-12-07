import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  type ReactElement,
  type ReactNode,
} from 'react'
import type { Product } from '../types'
import { storeLink } from '../util'

/* ---------- formatting ---------- */

export const formatMoney = (amount: number | null | undefined, currency: string) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: currency || 'USD' }).format(
    Number(amount) || 0,
  )

export const formatDateTime = (value: string | null | undefined) =>
  value
    ? new Date(value).toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—'

/** "just now", "12 s ago", "5 min ago" … */
export const formatAgo = (value: string) => {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 1000))
  if (seconds < 45) return 'just now'
  if (seconds < 3600) return `${Math.round(seconds / 60)} min ago`
  if (seconds < 86_400) return `${Math.round(seconds / 3600)} h ago`
  return formatDateTime(value)
}

export const initialsOf = (name: string, email: string) => (name.trim() || email).slice(0, 1).toUpperCase()

/* ---------- small building blocks ---------- */

export const Spinner = ({ label = 'Loading' }: { label?: string }) => (
  <span className="spinner" role="status" aria-label={label} />
)

export const ErrorNote = ({ children }: { children: ReactNode }) => <p className="error-note">{children}</p>

/**
 * A labelled form field. The input, textarea or select inside gets the label's
 * id, and the API's message for the field (or the hint) is read with it.
 */
export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string
  hint?: string
  error?: string
  children: ReactNode
  className?: string
}) {
  const id = useId()
  const note = error
    ? { id: `${id}-note`, className: 'field-error', text: error }
    : hint
      ? { id: `${id}-note`, className: 'field-hint', text: hint }
      : null
  const control = Children.map(children, (child) => {
    if (!isValidElement(child) || !CONTROL_TAGS.includes(child.type as string)) return child
    return cloneElement(child as ReactElement<Record<string, unknown>>, {
      id,
      'aria-invalid': error ? true : undefined,
      'aria-describedby': note?.id,
    })
  })

  return (
    <div className={`field${className ? ` ${className}` : ''}${error ? ' has-error' : ''}`}>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {control}
      {note ? (
        <span id={note.id} className={note.className}>
          {note.text}
        </span>
      ) : null}
    </div>
  )
}

const CONTROL_TAGS = ['input', 'textarea', 'select']

export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={`toggle${checked ? ' is-on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="toggle-knob" />
    </button>
  )
}

/** Dialog that closes on Escape or on a click outside. `onClose` should be a stable function. */
export function Modal({
  title,
  eyebrow,
  onClose,
  children,
  footer,
  wide,
}: {
  title: string
  eyebrow?: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    panel.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previous?.focus()
    }
  }, [onClose])

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className={`modal${wide ? ' modal-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        ref={panel}
        tabIndex={-1}
      >
        <header className="modal-head">
          <div>
            {eyebrow && <span className="eyebrow">{eyebrow}</span>}
            <h2>{title}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>
  )
}

/** A product's picture — uploaded, the built-in brand artwork, or a monogram tile when there is none. */
export function ProductThumb({
  product,
  storeUrl,
  large,
}: {
  product: Pick<Product, 'name' | 'mark' | 'visual' | 'image'>
  storeUrl: string
  large?: boolean
}) {
  const source = product.image ? storeLink(storeUrl, product.image) : null
  return (
    <span className={`thumb thumb-${product.visual}${large ? ' thumb-large' : ''}`}>
      {source ? (
        <img
          src={source}
          alt=""
          loading="lazy"
          onError={(event) => {
            event.currentTarget.hidden = true
          }}
        />
      ) : null}
      <span className="thumb-mark" aria-hidden="true">
        {product.mark || product.name.slice(0, 1)}
      </span>
    </span>
  )
}
