import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react'
import { ApiError, api, messageOf, type Notify } from '../api'
import { DETAIL_FIELDS, VISUALS, type DetailKey, type Product, type ProductInput } from '../types'
import { storeLink } from '../util'
import { Field, Modal, ProductThumb, Toggle } from './ui'

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

const emptyInput: ProductInput = {
  name: '',
  brand: '',
  category: '',
  duration: '1 Month',
  price: '',
  originalPrice: '',
  rating: '',
  reviews: '',
  delivery: '',
  badge: '',
  stock: '',
  description: '',
  mark: '',
  visual: 'pearl',
  details: { premiumFeatures: '', activationMethod: '', activationRequirements: '', importantNotes: '' },
  active: true,
  detailsPublished: true,
}

const textInput = (value: string, max: number, onChange: (value: string) => void, props: object = {}) => (
  <input value={value} maxLength={max} onChange={(event) => onChange(event.target.value)} {...props} />
)

export default function ProductForm({
  initial,
  storeUrl,
  suggestions,
  onClose,
  onSaved,
  notify,
}: {
  /** The product being edited, or null when adding one. */
  initial: Product | null
  storeUrl: string
  suggestions: { brands: string[]; categories: string[]; durations: string[] }
  onClose: () => void
  onSaved: (product: Product, created: boolean) => void
  notify: Notify
}) {
  const [form, setForm] = useState<ProductInput>(() =>
    initial
      ? {
          name: initial.name,
          brand: initial.brand,
          category: initial.category,
          duration: initial.duration,
          price: String(initial.price),
          originalPrice: initial.originalPrice == null ? '' : String(initial.originalPrice),
          rating: initial.rating ? String(initial.rating) : '',
          reviews: initial.reviews == null ? '' : String(initial.reviews),
          delivery: initial.delivery ?? '',
          badge: initial.badge ?? '',
          stock: initial.stock ?? '',
          description: initial.description ?? '',
          mark: initial.mark ?? '',
          visual: initial.visual,
          details: {
            premiumFeatures: initial.details.premiumFeatures.join('\n'),
            activationMethod: initial.details.activationMethod.join('\n'),
            activationRequirements: initial.details.activationRequirements.join('\n'),
            importantNotes: initial.details.importantNotes.join('\n'),
          },
          active: initial.active,
          detailsPublished: initial.detailsPublished,
        }
      : { ...emptyInput, details: { ...emptyInput.details } },
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [pictureRemoved, setPictureRemoved] = useState(false)
  const [imageError, setImageError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [saving, setSaving] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  // The preview of a picked file is a local object URL — release it when it is no longer shown.
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview)
  }, [preview])

  const set = <K extends keyof ProductInput>(key: K, value: ProductInput[K]) =>
    setForm((current) => ({ ...current, [key]: value }))
  const setDetail = (key: DetailKey, value: string) =>
    setForm((current) => ({ ...current, details: { ...current.details, [key]: value } }))

  const acceptFile = (candidate: File | undefined) => {
    if (!candidate) return
    if (!IMAGE_TYPES.has(candidate.type)) {
      setImageError('Images must be JPG, PNG or WebP.')
      return
    }
    if (candidate.size > MAX_IMAGE_BYTES) {
      setImageError('The image is larger than 5 MB.')
      return
    }
    setImageError('')
    setFile(candidate)
    setPictureRemoved(false)
    setPreview(URL.createObjectURL(candidate))
  }

  const currentPicture =
    preview ?? (initial?.image && !pictureRemoved ? storeLink(storeUrl, initial.image) : null)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (saving) return
    setErrors({})
    setSaving(true)
    try {
      const data: ProductInput = {
        ...form,
        ...(pictureRemoved && !file && initial?.imageIsUploaded ? { removeImage: true } : {}),
      }
      const result = initial
        ? await api.updateProduct(initial.productId, data, file)
        : await api.createProduct(data, file)
      notify(
        initial
          ? `“${result.product.name}” was updated`
          : `“${result.product.name}” was added to the inventory`,
      )
      onSaved(result.product, !initial)
    } catch (caught) {
      if (caught instanceof ApiError && Object.keys(caught.errors).length) setErrors(caught.errors)
      notify(messageOf(caught), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title={initial ? initial.name : 'Add product'}
      eyebrow={initial ? `Product #${initial.productId}` : 'New product'}
      onClose={onClose}
      wide
      footer={
        <>
          <span className="modal-foot-note">
            {initial ? 'Changes are live on the store as soon as you save.' : 'The product is live on the store as soon as you add it.'}
          </span>
          <button type="button" className="button button-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="product-form" className="button button-dark" disabled={saving}>
            {saving ? 'Saving…' : initial ? 'Save changes' : 'Add product'}
          </button>
        </>
      }
    >
      <form id="product-form" onSubmit={submit} noValidate>
        <fieldset className="form-section">
          <legend>The product</legend>
          <div className="form-grid">
            <Field label="Product name" error={errors.name} className="span-2">
              {textInput(form.name, 140, (value) => set('name', value), {
                placeholder: 'e.g. ChatGPT Plus · 1 Month',
              })}
            </Field>
            <Field
              label="Application (brand)"
              error={errors.brand}
              hint="Products of the same application share a page on the store."
            >
              {textInput(form.brand, 60, (value) => set('brand', value), {
                list: 'brand-suggestions',
                placeholder: 'e.g. OpenAI',
              })}
            </Field>
            <Field label="Category" error={errors.category}>
              {textInput(form.category, 60, (value) => set('category', value), {
                list: 'category-suggestions',
                placeholder: 'e.g. AI & Research',
              })}
            </Field>
            <Field label="Duration" error={errors.duration} hint="Shown on the product card.">
              {textInput(form.duration, 60, (value) => set('duration', value), {
                list: 'duration-suggestions',
                placeholder: 'e.g. 12 Months',
              })}
            </Field>
            <Field label="Price (USD)" error={errors.price}>
              {textInput(form.price, 12, (value) => set('price', value), {
                type: 'number',
                step: '0.01',
                min: '0.5',
                inputMode: 'decimal',
              })}
            </Field>
            <Field
              label="Original price (USD)"
              error={errors.originalPrice}
              hint="Shown crossed out. Leave empty for no strike-through."
            >
              {textInput(form.originalPrice, 12, (value) => set('originalPrice', value), {
                type: 'number',
                step: '0.01',
                min: '0.5',
                inputMode: 'decimal',
              })}
            </Field>
            <Field label="Badge" error={errors.badge} hint="Small label on the card, e.g. “Bestseller”.">
              {textInput(form.badge, 60, (value) => set('badge', value))}
            </Field>
            <Field label="Delivery time" error={errors.delivery} hint="e.g. Instant – 1 hour">
              {textInput(form.delivery, 80, (value) => set('delivery', value))}
            </Field>
            <Field label="Stock label" error={errors.stock} hint="Optional, e.g. “In Stock”.">
              {textInput(form.stock, 40, (value) => set('stock', value))}
            </Field>
            <Field label="Description" error={errors.description} className="span-2">
              <textarea
                rows={3}
                maxLength={800}
                value={form.description}
                onChange={(event) => set('description', event.target.value)}
              />
            </Field>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend>Picture and tile</legend>
          <div className="picture-row">
            <ProductThumb
              product={{ name: form.name, mark: form.mark, visual: form.visual, image: currentPicture }}
              storeUrl={storeUrl}
              large
            />
            <div
              className={`dropzone${dragging ? ' is-dragging' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => fileInput.current?.click()}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  fileInput.current?.click()
                }
              }}
              onDragOver={(event) => {
                event.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event: DragEvent<HTMLDivElement>) => {
                event.preventDefault()
                setDragging(false)
                acceptFile(event.dataTransfer.files[0])
              }}
            >
              <strong>{file ? file.name : currentPicture ? 'Replace picture' : 'Add a picture'}</strong>
              <span>Click or drop an image here · JPG, PNG or WebP up to 5 MB</span>
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={(event: ChangeEvent<HTMLInputElement>) => {
                  acceptFile(event.target.files?.[0])
                  event.target.value = ''
                }}
              />
            </div>
            {currentPicture ? (
              <button
                type="button"
                className="link-button"
                onClick={() => {
                  setFile(null)
                  setPreview(null)
                  setPictureRemoved(true)
                  setImageError('')
                }}
              >
                Remove picture
              </button>
            ) : null}
          </div>
          {imageError && <p className="error-note">{imageError}</p>}
          {initial && !initial.imageIsUploaded && !file ? (
            <p className="field-hint">
              Without an uploaded picture the store shows its built-in artwork for “{initial.brand}”.
            </p>
          ) : null}
          <div className="form-grid">
            <Field label="Tile style" hint="Background of the product tile when it has no picture.">
              <div className="swatches">
                {VISUALS.map((visual) => (
                  <button
                    key={visual.id}
                    type="button"
                    className={`swatch tile-${visual.id}${form.visual === visual.id ? ' is-selected' : ''}`}
                    aria-pressed={form.visual === visual.id}
                    title={visual.label}
                    onClick={() => set('visual', visual.id)}
                  >
                    <span>{visual.label}</span>
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Tile monogram" error={errors.mark} hint="Up to 6 characters shown on the tile.">
              {textInput(form.mark, 6, (value) => set('mark', value))}
            </Field>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend>Product page details</legend>
          <div className="form-grid">
            <Field label="Rating" error={errors.rating} hint="0–5 stars. Leave empty for no stars.">
              {textInput(form.rating, 4, (value) => set('rating', value), {
                type: 'number',
                step: '0.1',
                min: '0',
                max: '5',
                inputMode: 'decimal',
              })}
            </Field>
            <Field label="Review count" error={errors.reviews}>
              {textInput(form.reviews, 8, (value) => set('reviews', value), {
                type: 'number',
                step: '1',
                min: '0',
                inputMode: 'numeric',
              })}
            </Field>
            {DETAIL_FIELDS.map(({ key, label, hint }) => (
              <Field key={key} label={label} hint={`${hint} · one entry per line`} className="span-2">
                <textarea rows={3} value={form.details[key]} onChange={(event) => setDetail(key, event.target.value)} />
              </Field>
            ))}
          </div>
          <div className="form-toggles">
            <div className="form-toggle">
              <Toggle checked={form.active} onChange={(next) => set('active', next)} label="Visible in the store" />
              <div>
                <strong>Visible in the store</strong>
                <span>Off hides the product, and it can no longer be ordered.</span>
              </div>
            </div>
            <div className="form-toggle">
              <Toggle
                checked={form.detailsPublished}
                onChange={(next) => set('detailsPublished', next)}
                label="Show detail sections"
              />
              <div>
                <strong>Show detail sections</strong>
                <span>Features, activation and notes on the product page.</span>
              </div>
            </div>
          </div>
        </fieldset>

        <datalist id="brand-suggestions">
          {suggestions.brands.map((brand) => (
            <option key={brand} value={brand} />
          ))}
        </datalist>
        <datalist id="category-suggestions">
          {suggestions.categories.map((category) => (
            <option key={category} value={category} />
          ))}
        </datalist>
        <datalist id="duration-suggestions">
          {suggestions.durations.map((duration) => (
            <option key={duration} value={duration} />
          ))}
        </datalist>
      </form>
    </Modal>
  )
}
