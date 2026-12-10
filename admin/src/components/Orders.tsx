import { useCallback, useEffect, useRef, useState } from 'react'
import { api, messageOf, openProof, type Notify } from '../api'
import {
  EMAILING_STATUSES,
  ORDER_STATUSES,
  PAYMENT_METHOD_LABEL,
  PROOF_STATUS_LABEL,
  statusLabel,
  statusTone,
  type Order,
  type OrderStatus,
  type OrdersResult,
} from '../types'
import { ErrorNote, Field, formatAgo, formatDateTime, formatMoney, Modal, Spinner, Toggle } from './ui'
import { whatsappHref } from '../util'

const PER_PAGE = 25
const REFRESH_MS = 10_000

/** The value after the user stopped changing it for `delay` ms. */
function useDebounced<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

export default function Orders({
  notify,
  onCounts,
}: {
  notify: Notify
  /** Receives the counters of the latest fetch, for the badge in the navigation. */
  onCounts: (counts: Record<string, number>) => void
}) {
  const [data, setData] = useState<OrdersResult | null>(null)
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const term = useDebounced(search, 300)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [live, setLive] = useState(true)
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [changing, setChanging] = useState<{ order: Order; next: OrderStatus } | null>(null)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [fresh, setFresh] = useState<string[]>([])
  // Orders that were already on screen — a newly arriving one is highlighted.
  const seen = useRef(new Set<string>())
  const firstFetch = useRef(true)
  // Number of the newest request; an older answer that arrives late is dropped.
  const requestId = useRef(0)
  const inFlight = useRef(false)

  const load = useCallback(
    async (background = false) => {
      // A background refresh never piles up behind a running request.
      if (background && inFlight.current) return
      const id = ++requestId.current
      inFlight.current = true
      try {
        const result = await api.orders({ status, q: term.trim(), page, perPage: PER_PAGE })
        if (id !== requestId.current) return
        setData(result)
        setError('')
        setUpdatedAt(new Date().toISOString())
        onCounts(result.counts)

        const arrived: string[] = []
        for (const order of result.orders) {
          if (!seen.current.has(order.id)) {
            seen.current.add(order.id)
            if (!firstFetch.current) arrived.push(order.id)
          }
        }
        firstFetch.current = false
        if (arrived.length) {
          setFresh((current) => [...current, ...arrived])
          setTimeout(() => setFresh((current) => current.filter((id_) => !arrived.includes(id_))), 12_000)
        }
      } catch (caught) {
        if (id === requestId.current) setError(messageOf(caught))
      } finally {
        if (id === requestId.current) {
          inFlight.current = false
          setLoading(false)
        }
      }
    },
    [status, term, page, onCounts],
  )

  useEffect(() => {
    void load()
  }, [load])

  // Live updates: every 10 seconds, and as soon as the tab is looked at again.
  useEffect(() => {
    if (!live) return
    const tick = () => {
      if (document.visibilityState === 'visible') void load(true)
    }
    const timer = window.setInterval(tick, REFRESH_MS)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [live, load])

  // The last order of the last page vanished → step back to the page that still has orders.
  useEffect(() => {
    if (data && data.orders.length === 0 && data.total > 0 && page > 1) {
      setPage(Math.max(1, Math.ceil(data.total / PER_PAGE)))
    }
  }, [data, page])

  const closeDialog = useCallback(() => {
    if (!saving) setChanging(null)
  }, [saving])

  const askStatus = (order: Order, next: OrderStatus) => {
    if (next === order.status) return
    setNote('')
    setChanging({ order, next })
  }

  const confirmStatus = async () => {
    if (!changing) return
    setSaving(true)
    try {
      const result = await api.updateOrder(changing.order.id, changing.next, note.trim())
      setData((current) =>
        current
          ? {
              ...current,
              orders: current.orders.map((order) =>
                order.id === result.order.id ? { ...order, ...result.order } : order,
              ),
            }
          : current,
      )
      notify(`Order ${changing.order.orderReference} is now “${statusLabel(changing.next)}”`)
      setChanging(null)
      void load(true)
    } catch (caught) {
      notify(messageOf(caught), 'error')
    } finally {
      setSaving(false)
    }
  }

  const orders = data?.orders ?? []
  const counts = data?.counts ?? {}
  const lastPage = data ? Math.max(1, Math.ceil(data.total / PER_PAGE)) : 1
  const showingFrom = data?.total ? (data.page - 1) * data.perPage + 1 : 0
  const showingTo = data ? (data.page - 1) * data.perPage + orders.length : 0
  const emailNote = changing ? EMAILING_STATUSES[changing.next] : undefined

  return (
    <section>
      <header className="page-head">
        <div>
          <span className="eyebrow">Orders</span>
          <h1>Orders</h1>
          <p className="page-sub">{updatedAt ? <>Updated {formatAgo(updatedAt)}</> : 'Loading the latest orders'}</p>
        </div>
        <div className="live-toggle">
          <span className={`live-dot${live ? ' is-live' : ''}`} aria-hidden="true" />
          <span>Live updates</span>
          <Toggle checked={live} onChange={setLive} label="Live updates" />
        </div>
      </header>

      <div className="status-chips" role="group" aria-label="Filter by status">
        <button
          type="button"
          className={`chip${status === '' ? ' is-active' : ''}`}
          aria-pressed={status === ''}
          onClick={() => {
            setStatus('')
            setPage(1)
          }}
        >
          All <span className="chip-count">{counts.all ?? 0}</span>
        </button>
        {ORDER_STATUSES.map((name) => (
          <button
            key={name}
            type="button"
            className={`chip chip-${statusTone(name)}${status === name ? ' is-active' : ''}`}
            aria-pressed={status === name}
            onClick={() => {
              setStatus(name)
              setPage(1)
            }}
          >
            {statusLabel(name)} <span className="chip-count">{counts[name] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <input
          className="search"
          type="search"
          placeholder="Search by order ID, customer, email or WhatsApp number…"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
          aria-label="Search orders"
        />
      </div>

      {error ? (
        <div className="state-card">
          <h2>Orders could not be loaded</h2>
          <ErrorNote>{error}</ErrorNote>
          <button type="button" className="button button-dark" onClick={() => void load()}>
            Try again
          </button>
        </div>
      ) : loading ? (
        <div className="loading-row">
          <Spinner label="Loading orders" />
        </div>
      ) : orders.length === 0 ? (
        <div className="state-card">
          <h2>{search || status ? 'No orders match' : 'No orders yet'}</h2>
          <p>{search || status ? 'Try another search or filter.' : 'New orders appear here by themselves.'}</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table table-orders">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Items</th>
                <th className="align-right">Total</th>
                <th>Payment</th>
                <th>Status</th>
                <th className="align-right">
                  <span className="sr-only">Details</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <OrderRows
                  key={order.id}
                  order={order}
                  isExpanded={expanded === order.id}
                  isFresh={fresh.includes(order.id)}
                  onToggle={() => setExpanded(expanded === order.id ? null : order.id)}
                  onStatus={(next) => askStatus(order, next)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.total > 0 ? (
        <footer className="pager">
          <span>
            Showing {showingFrom}–{showingTo} of {data.total}
          </span>
          <div className="pager-buttons">
            <button
              type="button"
              className="button button-outline button-small"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            <span>
              Page {data.page} of {lastPage}
            </span>
            <button
              type="button"
              className="button button-outline button-small"
              disabled={page >= lastPage}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </footer>
      ) : null}

      {changing ? (
        <Modal
          title="Change order status"
          eyebrow={changing.order.orderReference}
          onClose={closeDialog}
          footer={
            <>
              <button type="button" className="button button-outline" onClick={closeDialog} disabled={saving}>
                Cancel
              </button>
              <button
                type="button"
                className={`button ${statusTone(changing.next) === 'bad' ? 'button-danger' : 'button-dark'}`}
                onClick={() => void confirmStatus()}
                disabled={saving}
              >
                {saving ? 'Saving…' : `Set to ${statusLabel(changing.next)}`}
              </button>
            </>
          }
        >
          <p className="dialog-status">
            {statusLabel(changing.order.status)} <span aria-hidden="true">→</span>{' '}
            <strong className={`pill pill-${statusTone(changing.next)}`}>{statusLabel(changing.next)}</strong>
          </p>
          <Field label="Note" hint={emailNote ?? 'No email is sent for this status.'}>
            <textarea
              rows={3}
              maxLength={1000}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={
                emailNote
                  ? 'Added to the customer’s email (recommended for rejections and requests).'
                  : 'For your own records.'
              }
            />
          </Field>
        </Modal>
      ) : null}
    </section>
  )
}

/* ---------- one order: its table row + the expandable details ---------- */

/** Tone of a payment proof's own status (pending / verified / rejected / …). */
const proofTone = (status: string) =>
  ({ pending: 'warn', verified: 'ok', rejected: 'bad', additional_information_required: 'info' })[status] ??
  'neutral'

function OrderRows({
  order,
  isExpanded,
  isFresh,
  onToggle,
  onStatus,
}: {
  order: Order
  isExpanded: boolean
  isFresh: boolean
  onToggle: () => void
  onStatus: (next: OrderStatus) => void
}) {
  const payment = order.payment
  const firstLine = order.lines[0]?.productName ?? '—'
  const moreCount = order.lines.length - 1
  const whatsapp = order.customerPhone ? whatsappHref(order.customerPhone) : null

  return (
    <>
      <tr className={`${isFresh ? 'row-fresh' : ''}${isExpanded ? ' row-open' : ''}`}>
        <td>
          <div className="cell-stack">
            <strong>{order.orderReference}</strong>
            <span>{formatDateTime(order.createdAt)}</span>
          </div>
        </td>
        <td>
          <div className="cell-stack">
            <strong>{order.customerName || '—'}</strong>
            <span>{order.customerEmail}</span>
            {order.customerPhone ? (
              <span>
                {whatsapp ? (
                  <a href={whatsapp} target="_blank" rel="noreferrer" title="Open the chat in WhatsApp">
                    WhatsApp
                  </a>
                ) : (
                  'WhatsApp'
                )}{' '}
                {order.customerPhone}
              </span>
            ) : null}
          </div>
        </td>
        <td>
          <div className="cell-stack">
            <strong>
              {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
            </strong>
            <span title={order.lines.map((line) => line.productName).join(', ')}>
              {firstLine}
              {moreCount > 0 ? ` +${moreCount} more` : ''}
            </span>
          </div>
        </td>
        <td className="align-right cell-price">
          <strong>{formatMoney(order.finalTotal, order.currency)}</strong>
        </td>
        <td>
          {payment ? (
            <div className="cell-stack">
              <strong>{PAYMENT_METHOD_LABEL[payment.method] ?? payment.method}</strong>
              <span className={`text-${proofTone(payment.status)}`}>
                {PROOF_STATUS_LABEL[payment.status] ?? payment.status} ·{' '}
                <button
                  type="button"
                  className="link-button as-text"
                  onClick={() => void openProof(payment.submissionId)}
                >
                  view proof
                </button>
              </span>
            </div>
          ) : (
            <span className="text-muted">No payment submitted</span>
          )}
        </td>
        <td>
          <select
            className={`status-select pill-${statusTone(order.status)}`}
            value={order.status}
            aria-label={`Status of order ${order.orderReference}`}
            onChange={(event) => onStatus(event.target.value as OrderStatus)}
          >
            {ORDER_STATUSES.map((name) => (
              <option key={name} value={name}>
                {statusLabel(name)}
              </option>
            ))}
          </select>
        </td>
        <td className="align-right">
          <button
            type="button"
            className={`icon-button expand-button${isExpanded ? ' is-open' : ''}`}
            aria-label={`${isExpanded ? 'Hide' : 'Show'} details of order ${order.orderReference}`}
            aria-expanded={isExpanded}
            onClick={onToggle}
          >
            ⌄
          </button>
        </td>
      </tr>
      {isExpanded ? (
        <tr className="detail-row">
          <td colSpan={7}>
            <div className="order-detail">
              <section>
                <h3>Items</h3>
                <table className="line-table">
                  <tbody>
                    {order.lines.map((line, index) => (
                      <tr key={`${line.productId}-${index}`}>
                        <td>
                          {line.productName}
                          {line.duration ? <span className="text-muted"> · {line.duration}</span> : null}
                        </td>
                        <td className="align-right">×{line.quantity}</td>
                        <td className="align-right">{formatMoney(line.total, order.currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <dl className="totals">
                  <div>
                    <dt>Subtotal</dt>
                    <dd>{formatMoney(order.subtotal, order.currency)}</dd>
                  </div>
                  {order.discountAmount ? (
                    <div>
                      <dt>Reseller discount</dt>
                      <dd>−{formatMoney(order.discountAmount, order.currency)}</dd>
                    </div>
                  ) : null}
                  <div className="totals-final">
                    <dt>Total</dt>
                    <dd>{formatMoney(order.finalTotal, order.currency)}</dd>
                  </div>
                </dl>
              </section>

              <section>
                <h3>Customer</h3>
                <dl className="facts">
                  <div>
                    <dt>Name</dt>
                    <dd>{order.customerName || '—'}</dd>
                  </div>
                  <div>
                    <dt>Email</dt>
                    <dd>
                      <a href={`mailto:${order.customerEmail}`}>{order.customerEmail}</a>
                    </dd>
                  </div>
                  <div>
                    <dt>WhatsApp</dt>
                    <dd>
                      {whatsapp ? (
                        <a href={whatsapp} target="_blank" rel="noreferrer">
                          {order.customerPhone}
                        </a>
                      ) : (
                        order.customerPhone || '—'
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt>Placed</dt>
                    <dd>{formatDateTime(order.createdAt)}</dd>
                  </div>
                  <div>
                    <dt>Last change</dt>
                    <dd>{formatDateTime(order.updatedAt)}</dd>
                  </div>
                </dl>
              </section>

              <section>
                <h3>Payment</h3>
                {payment ? (
                  <dl className="facts">
                    <div>
                      <dt>Method</dt>
                      <dd>{PAYMENT_METHOD_LABEL[payment.method] ?? payment.method}</dd>
                    </div>
                    <div>
                      <dt>Proof</dt>
                      <dd>{PROOF_STATUS_LABEL[payment.status] ?? payment.status}</dd>
                    </div>
                    <div>
                      <dt>Transaction ref.</dt>
                      <dd>{payment.transactionReference || '—'}</dd>
                    </div>
                    <div>
                      <dt>Amount sent</dt>
                      <dd>
                        {formatMoney(payment.amountTransferred, payment.settlementCurrency)} of{' '}
                        {formatMoney(payment.requiredAmount, payment.settlementCurrency)}
                      </dd>
                    </div>
                    <div>
                      <dt>Screenshot</dt>
                      <dd>
                        <button
                          type="button"
                          className="link-button as-text"
                          onClick={() => void openProof(payment.submissionId)}
                        >
                          Open payment proof
                        </button>
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="text-muted">The customer has not submitted a payment yet.</p>
                )}
              </section>
            </div>
          </td>
        </tr>
      ) : null}
    </>
  )
}
