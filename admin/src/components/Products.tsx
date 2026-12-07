import { useCallback, useMemo, useState } from 'react'
import { api, messageOf, type Notify } from '../api'
import type { Product } from '../types'
import ProductForm from './ProductForm'
import { formatDateTime, formatMoney, Modal, ProductThumb, Spinner, Toggle } from './ui'

type Sort = 'catalogue' | 'updated' | 'name' | 'price-asc' | 'price-desc'
type Visibility = 'all' | 'visible' | 'hidden'

const SORTS: { id: Sort; label: string }[] = [
  { id: 'catalogue', label: 'Catalogue order' },
  { id: 'updated', label: 'Recently changed' },
  { id: 'name', label: 'Name A–Z' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
]

export default function Products({
  products,
  storeUrl,
  onChange,
  notify,
}: {
  products: Product[]
  storeUrl: string
  onChange: (products: Product[]) => void
  notify: Notify
}) {
  const [search, setSearch] = useState('')
  const [brand, setBrand] = useState('all')
  const [visibility, setVisibility] = useState<Visibility>('all')
  const [sort, setSort] = useState<Sort>('catalogue')
  const [editing, setEditing] = useState<Product | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Product | null>(null)
  const [deletingBusy, setDeletingBusy] = useState(false)
  const [togglingId, setTogglingId] = useState<number | null>(null)

  const suggestions = useMemo(
    () => ({
      brands: [...new Set(products.map((product) => product.brand))].sort((a, b) => a.localeCompare(b)),
      categories: [...new Set(products.map((product) => product.category))].sort((a, b) =>
        a.localeCompare(b),
      ),
      durations: [...new Set(products.map((product) => product.duration))].sort((a, b) =>
        a.localeCompare(b),
      ),
    }),
    [products],
  )

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase()
    const shown = products.filter((product) => {
      if (brand !== 'all' && product.brand !== brand) return false
      if (visibility === 'visible' && !product.active) return false
      if (visibility === 'hidden' && product.active) return false
      if (!term) return true
      return [product.name, product.brand, product.category, product.badge ?? '', String(product.productId)].some(
        (value) => value.toLowerCase().includes(term),
      )
    })
    const compare: Record<Sort, (a: Product, b: Product) => number> = {
      catalogue: (a, b) => a.productId - b.productId,
      updated: (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      name: (a, b) => a.name.localeCompare(b.name),
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price,
    }
    return [...shown].sort(compare[sort])
  }, [products, search, brand, visibility, sort])

  const visibleCount = useMemo(() => products.filter((product) => product.active).length, [products])

  const closeForm = useCallback(() => setEditing(null), [])
  const cancelDelete = useCallback(() => setDeleting(null), [])

  const saved = (product: Product, created: boolean) => {
    onChange(
      created
        ? [...products, product]
        : products.map((row) => (row.productId === product.productId ? product : row)),
    )
    setEditing(null)
  }

  const toggleActive = async (product: Product) => {
    setTogglingId(product.productId)
    try {
      const result = await api.updateProduct(product.productId, { active: !product.active })
      onChange(products.map((row) => (row.productId === product.productId ? result.product : row)))
      notify(
        result.product.active
          ? `“${product.name}” is visible in the store again`
          : `“${product.name}” is hidden from the store`,
      )
    } catch (error) {
      notify(messageOf(error), 'error')
    } finally {
      setTogglingId(null)
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setDeletingBusy(true)
    try {
      await api.deleteProduct(deleting.productId)
      onChange(products.filter((row) => row.productId !== deleting.productId))
      notify(`“${deleting.name}” was deleted`)
      setDeleting(null)
    } catch (error) {
      notify(messageOf(error), 'error')
    } finally {
      setDeletingBusy(false)
    }
  }

  return (
    <section>
      <header className="page-head">
        <div>
          <span className="eyebrow">Inventory</span>
          <h1>Products</h1>
          <p className="page-sub">
            {visibleCount} of {products.length} products are visible in the store
          </p>
        </div>
        <button type="button" className="button button-dark" onClick={() => setEditing('new')}>
          Add product
        </button>
      </header>

      <div className="toolbar">
        <input
          className="search"
          type="search"
          placeholder="Search products, applications, categories…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search products"
        />
        <select value={brand} onChange={(event) => setBrand(event.target.value)} aria-label="Application">
          <option value="all">All applications</option>
          {suggestions.brands.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <select
          value={visibility}
          onChange={(event) => setVisibility(event.target.value as Visibility)}
          aria-label="Visibility"
        >
          <option value="all">All products</option>
          <option value="visible">Visible in store</option>
          <option value="hidden">Hidden</option>
        </select>
        <select value={sort} onChange={(event) => setSort(event.target.value as Sort)} aria-label="Sort">
          {SORTS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
        <span className="toolbar-count">
          {rows.length} {rows.length === 1 ? 'product' : 'products'}
        </span>
      </div>

      {rows.length ? (
        <div className="table-wrap">
          <table className="table table-products">
            <thead>
              <tr>
                <th>Product</th>
                <th>Application</th>
                <th>Category</th>
                <th className="align-right">Price</th>
                <th>In store</th>
                <th>Changed</th>
                <th className="align-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((product) => (
                <tr
                  key={product.productId}
                  className={product.active ? undefined : 'row-muted'}
                  onClick={() => setEditing(product)}
                >
                  <td>
                    <div className="cell-product">
                      <ProductThumb product={product} storeUrl={storeUrl} />
                      <div className="cell-product-text">
                        <strong>{product.name}</strong>
                        <span>
                          #{product.productId} · {product.duration}
                          {product.badge ? ` · ${product.badge}` : ''}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td>{product.brand}</td>
                  <td>{product.category}</td>
                  <td className="align-right cell-price">
                    <strong>{formatMoney(product.price, 'USD')}</strong>
                    {product.originalPrice ? <s>{formatMoney(product.originalPrice, 'USD')}</s> : null}
                  </td>
                  {/* the switch must not also open the product (the row is clickable) */}
                  <td onClick={(event) => event.stopPropagation()}>
                    <Toggle
                      checked={product.active}
                      disabled={togglingId === product.productId}
                      onChange={() => void toggleActive(product)}
                      label={`${product.active ? 'Hide' : 'Show'} ${product.name} in the store`}
                    />
                  </td>
                  <td className="cell-date">{formatDateTime(product.updatedAt)}</td>
                  <td className="align-right cell-actions">
                    <button
                      type="button"
                      className="button button-outline button-small"
                      onClick={(event) => {
                        event.stopPropagation()
                        setEditing(product)
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Delete ${product.name}`}
                      onClick={(event) => {
                        event.stopPropagation()
                        setDeleting(product)
                      }}
                    >
                      ×
                      <span className="sr-only">Delete</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : products.length ? (
        <div className="state-card">
          <h2>No products match</h2>
          <p>Try another search term or filter.</p>
        </div>
      ) : (
        <div className="state-card">
          <h2>No products yet</h2>
          <p>Add the first product with the button above.</p>
        </div>
      )}

      {editing ? (
        <ProductForm
          key={editing === 'new' ? 'new' : editing.productId}
          initial={editing === 'new' ? null : editing}
          storeUrl={storeUrl}
          suggestions={suggestions}
          onClose={closeForm}
          onSaved={saved}
          notify={notify}
        />
      ) : null}

      {deleting ? (
        <Modal
          title="Delete this product?"
          eyebrow={deleting.name}
          onClose={cancelDelete}
          footer={
            <>
              <button type="button" className="button button-outline" onClick={cancelDelete} disabled={deletingBusy}>
                Keep it
              </button>
              <button type="button" className="button button-danger" onClick={() => void confirmDelete()} disabled={deletingBusy}>
                {deletingBusy ? <Spinner label="Deleting" /> : null}
                {deletingBusy ? 'Deleting…' : 'Delete product'}
              </button>
            </>
          }
        >
          <p>
            “{deleting.name}” disappears from the store immediately and can no longer be ordered. Orders that
            already contain it are not changed.
          </p>
          <p className="warning-note">This cannot be undone.</p>
        </Modal>
      ) : null}
    </section>
  )
}
