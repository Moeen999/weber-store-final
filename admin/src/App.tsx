import { useCallback, useEffect, useRef, useState } from 'react'
import { api, messageOf, onNotify, onUnauthorized, type Notify, type ToastTone } from './api'
import type { Admin, Product } from './types'
import Login from './components/Login'
import Shell, { type View } from './components/Shell'
import Products from './components/Products'
import Orders from './components/Orders'
import { Spinner } from './components/ui'

/** `undefined` while the app is checking whether there is a session. */
type Session = { admin: Admin } | null | undefined
type Inventory = { storeUrl: string; products: Product[] }

export default function App() {
  const [session, setSession] = useState<Session>(undefined)
  const [view, setView] = useState<View>('orders')
  const [toast, setToast] = useState<{ message: string; tone: ToastTone } | null>(null)
  const [inventory, setInventory] = useState<Inventory | null>(null)
  const [inventoryFailed, setInventoryFailed] = useState(false)
  const [paymentsToVerify, setPaymentsToVerify] = useState(0)
  const loadingInventory = useRef(false)

  // Any "not signed in" answer from the API sends the user back to the login form.
  useEffect(() => onUnauthorized(() => setSession(null)), [])

  useEffect(() => {
    api.me().then(
      (result) => setSession({ admin: result.admin }),
      () => setSession(null),
    )
  }, [])

  const notify: Notify = useCallback((message, tone = 'ok') => setToast({ message, tone }), [])
  // Toasts for helpers that run outside React (opening payment proofs).
  useEffect(() => onNotify(notify), [notify])

  const handleCounts = useCallback(
    (counts: Record<string, number>) => setPaymentsToVerify(counts.pending_payment_verification ?? 0),
    [],
  )

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), toast.tone === 'error' ? 6500 : 4000)
    return () => clearTimeout(timer)
  }, [toast])

  const loadInventory = useCallback(async () => {
    if (loadingInventory.current) return
    loadingInventory.current = true
    try {
      const result = await api.products()
      setInventory({ storeUrl: result.storeUrl, products: result.products })
      setInventoryFailed(false)
    } catch (error) {
      setInventoryFailed(true)
      notify(messageOf(error), 'error')
    } finally {
      loadingInventory.current = false
    }
  }, [notify])

  // The inventory is loaded the first time it is opened (and again after signing in anew).
  useEffect(() => {
    if (session && view === 'inventory' && !inventory && !inventoryFailed) void loadInventory()
  }, [session, view, inventory, inventoryFailed, loadInventory])

  const signOut = async () => {
    setSession(null)
    setInventory(null)
    setInventoryFailed(false)
    try {
      await api.logout()
    } catch {
      // The cookie may already be gone; the user is signed out either way.
    }
  }

  if (session === undefined) {
    return (
      <div className="splash">
        <span className="splash-mark">WEBER</span>
        <Spinner label="Opening the admin portal" />
      </div>
    )
  }

  return (
    <>
      {session === null ? (
        <Login
          onSignedIn={(admin) => {
            setInventory(null)
            setInventoryFailed(false)
            setPaymentsToVerify(0)
            setSession({ admin })
          }}
        />
      ) : (
        <Shell
          admin={session.admin}
          view={view}
          paymentsToVerify={paymentsToVerify}
          onNavigate={setView}
          onSignOut={signOut}
        >
          {view === 'inventory' ? (
            inventory ? (
              <Products
                products={inventory.products}
                storeUrl={inventory.storeUrl}
                onChange={(products) => setInventory({ storeUrl: inventory.storeUrl, products })}
                notify={notify}
              />
            ) : inventoryFailed ? (
              <div className="state-card">
                <h2>The inventory could not be loaded</h2>
                <p>Check that the API is running, then try again.</p>
                <button
                  type="button"
                  className="button button-dark"
                  onClick={() => {
                    setInventoryFailed(false)
                    void loadInventory()
                  }}
                >
                  Try again
                </button>
              </div>
            ) : (
              <div className="loading-row">
                <Spinner label="Loading the inventory" />
              </div>
            )
          ) : (
            <Orders notify={notify} onCounts={handleCounts} />
          )}
        </Shell>
      )}
      {toast && (
        <div className={`toast toast-${toast.tone}`} role={toast.tone === 'error' ? 'alert' : 'status'}>
          {toast.message}
        </div>
      )}
    </>
  )
}
