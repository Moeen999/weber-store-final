import multer from 'multer'
import { Product } from '../models/Product.js'
import { env } from '../config/env.js'
import { HttpError, asyncHandler } from '../middleware/error.js'
import {
  catalogueChanged,
  listAdminProducts,
  nextProductId,
  toAdminProduct,
} from '../services/catalogue.js'
import { ImageUploadError, uploadImage, deleteCloudinaryImage } from '../services/storage.js'

// Vercel refuses request bodies over 4.5 MB, so the limit stays just under that.
const MAX_IMAGE_BYTES = 4 * 1024 * 1024
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const VISUALS = ['pearl', 'graphite', 'silver', 'onyx']
const DETAIL_KEYS = [
  'premiumFeatures',
  'activationMethod',
  'activationRequirements',
  'importantNotes',
]

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
})

/** Accepts an optional multipart `image`. A too-large file surfaces as `req.imageTooLarge`. */
export const uploadProductImage = (req, _res, next) =>
  upload.single('image')(req, _res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        req.imageTooLarge = true
        return next()
      }
      return next(new HttpError(400, 'The image could not be read.'))
    }
    next(err)
  })

const productIdParam = (req) => {
  if (!/^\d{1,9}$/.test(String(req.params.productId))) throw new HttpError(400, 'Invalid product')
  return Number(req.params.productId)
}

/** The product fields: the JSON body itself, or a `data` field when the request also carries an image. */
function readBody(req) {
  if (req.body?.data === undefined) return req.body ?? {}
  try {
    const parsed = JSON.parse(req.body.data)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object')
    return parsed
  } catch {
    throw new HttpError(400, 'The product details could not be read. Please try again.')
  }
}

/** Turns the submitted fields into database values. Unknown fields are dropped. */
function validateProduct(source, { partial = false } = {}) {
  const errors = {}
  const values = {}
  const empty = (key) =>
    source[key] === null || (typeof source[key] === 'string' && source[key].trim() === '')

  const text = (key, label, max, required = false) => {
    if (source[key] === undefined) {
      if (required && !partial) errors[key] = `${label} is required.`
      return
    }
    const value = typeof source[key] === 'string' ? source[key].trim().slice(0, max) : ''
    if (!value) {
      if (required) errors[key] = `${label} is required.`
      else values[key] = null
      return
    }
    values[key] = value
  }

  const number = (key, label, { min, max, integer = false, required = false }) => {
    if (source[key] === undefined) {
      if (required && !partial) errors[key] = `${label} is required.`
      return
    }
    if (empty(key)) {
      if (required) errors[key] = `${label} is required.`
      else values[key] = null
      return
    }
    const value = Number(source[key])
    if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
      errors[key] = `${label} must be a number between ${min} and ${max}.`
      return
    }
    values[key] = value
  }

  text('name', 'Product name', 140, true)
  text('brand', 'Application', 60, true)
  text('category', 'Category', 60, true)
  text('duration', 'Duration', 60, true)
  text('delivery', 'Delivery time', 80)
  text('badge', 'Badge', 60)
  text('stock', 'Stock label', 40)
  text('description', 'Description', 800)
  text('mark', 'Tile monogram', 6)

  number('price', 'Price (USD)', { min: 0.5, max: 10000, required: true })
  number('originalPrice', 'Original price (USD)', { min: 0.5, max: 10000 })
  number('rating', 'Rating', { min: 0, max: 5 })
  number('reviews', 'Review count', { min: 0, max: 1_000_000, integer: true })

  if (source.visual !== undefined) {
    if (!VISUALS.includes(source.visual)) errors.visual = 'Pick one of the four tile styles.'
    else values.visual = source.visual
  }
  for (const key of ['active', 'detailsPublished']) {
    if (typeof source[key] === 'boolean') values[key] = source[key]
  }
  if (source.details !== undefined && source.details !== null && typeof source.details === 'object') {
    values.details = Object.fromEntries(
      DETAIL_KEYS.map((key) => {
        const raw = source.details[key]
        const items = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split('\n') : []
        return [
          key,
          [...new Set(items.map((item) => String(item).trim().slice(0, 300)).filter(Boolean))].slice(
            0,
            40,
          ),
        ]
      }),
    )
  }
  return { values, errors }
}

/** Uploads the attached picture (if any) to Cloudinary. */
async function storeImage(req) {
  if (req.imageTooLarge) throw new HttpError(413, 'The image is larger than 4 MB.')
  if (!req.file) return null
  if (!IMAGE_TYPES.has(req.file.mimetype)) {
    throw new HttpError(415, 'Images must be JPG, PNG or WebP.')
  }
  try {
    const { url, publicId } = await uploadImage({
      buffer: req.file.buffer,
      mimetype: req.file.mimetype,
      filename: req.file.originalname || 'product',
    })
    return { image: url, imagePublicId: publicId }
  } catch (error) {
    if (error instanceof ImageUploadError) throw new HttpError(error.status, error.message)
    throw error
  }
}

const reject = (errors) =>
  new HttpError(400, 'Please correct the highlighted fields.', undefined, errors)

/** GET /api/admin/products — every product with its details and the picture the store shows. */
export const listProducts = asyncHandler(async (_req, res) => {
  res.json({ ok: true, storeUrl: env.siteUrl, products: await listAdminProducts() })
})

/** POST /api/admin/products — JSON, or multipart with a `data` JSON field and an `image` file. */
export const createProduct = asyncHandler(async (req, res) => {
  const { values, errors } = validateProduct(readBody(req))
  if (values.originalPrice != null && values.originalPrice <= values.price) {
    errors.originalPrice = 'The original price must be higher than the current price.'
  }
  if (Object.keys(errors).length) throw reject(errors)

  const uploaded = await storeImage(req)
  // New products join the end of the catalogue.
  const last = await Product.findOne({}).sort({ sortOrder: -1 }).select('sortOrder').lean()
  const product = await Product.create({
    ...values,
    productId: await nextProductId(),
    sortOrder: (last?.sortOrder ?? 0) + 1,
    ...uploaded,
  })
  await catalogueChanged()
  res.status(201).json({ ok: true, product: toAdminProduct(product.toObject()) })
})

/** PATCH /api/admin/products/:productId — only the sent fields change; `removeImage` drops the picture. */
export const updateProduct = asyncHandler(async (req, res) => {
  const existing = await Product.findOne({ productId: productIdParam(req), deletedAt: null }).lean()
  if (!existing) throw new HttpError(404, 'Product not found')

  const body = readBody(req)
  const { values, errors } = validateProduct(body, { partial: true })
  const merged = { ...existing, ...values }
  if (merged.originalPrice != null && merged.originalPrice <= merged.price) {
    errors.originalPrice = 'The original price must be higher than the current price.'
  }
  if (Object.keys(errors).length) throw reject(errors)

  const uploaded = await storeImage(req)
  const removeImage = body.removeImage === true
  const update = {
    ...values,
    ...uploaded,
    ...(removeImage && !uploaded ? { image: null, imagePublicId: null } : {}),
  }
  if (!Object.keys(update).length) throw new HttpError(400, 'Nothing to update.')

  const product = await Product.findOneAndUpdate({ _id: existing._id }, update, { new: true }).lean()
  // The picture that is no longer shown is deleted from Cloudinary.
  const replacedImage =
    (uploaded || removeImage) && existing.imagePublicId !== product.imagePublicId
      ? existing.imagePublicId
      : null
  if (replacedImage) deleteCloudinaryImage(replacedImage).catch(() => {})

  await catalogueChanged()
  res.json({ ok: true, product: toAdminProduct(product) })
})

/** DELETE /api/admin/products/:productId — the product disappears from the store and the list. */
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOneAndUpdate(
    { productId: productIdParam(req), deletedAt: null },
    { deletedAt: new Date(), active: false },
    { new: true },
  ).lean()
  if (!product) throw new HttpError(404, 'Product not found')
  await catalogueChanged()
  res.json({ ok: true })
})
