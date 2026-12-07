/* Mirrored from backend/src/services/storage.js — do not edit here.
   Change the file in backend/src and run `npm run sync:admin-server` (in backend/). */

import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { env } from '../config/env.js'
import { uploadDir } from '../config/paths.js'

const { cloudinary } = env

const CLOUDINARY_URL_PATTERN = /^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/
const CLOUDINARY_API = 'https://api.cloudinary.com/v1_1'
const PROOF_FOLDER = 'weber-store/payment-proofs'

/** A payment proof that could not be stored. `status` is what the customer is answered with. */
export class ProofStorageError extends Error {
  constructor(message, status = 502) {
    super(message)
    this.name = 'ProofStorageError'
    this.status = status
  }
}

/**
 * Where payment proofs are kept:
 *   local          — no Cloudinary keys: backend/uploads (development only)
 *   cloudinary     — keys complete
 *   misconfigured  — some Cloudinary keys set, but not all of them
 */
export function storageStatus() {
  if (cloudinary.url) {
    return CLOUDINARY_URL_PATTERN.test(cloudinary.url)
      ? { mode: 'cloudinary', problem: null }
      : {
          mode: 'misconfigured',
          problem: 'CLOUDINARY_URL must look like cloudinary://api_key:api_secret@cloud_name',
        }
  }
  const keys = [cloudinary.cloudName, cloudinary.apiKey, cloudinary.apiSecret]
  if (keys.every(Boolean)) return { mode: 'cloudinary', problem: null }
  if (keys.some(Boolean)) {
    return {
      mode: 'misconfigured',
      problem: 'CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET are all needed',
    }
  }
  return { mode: 'local', problem: null }
}

/** Credentials from CLOUDINARY_URL (cloudinary://key:secret@cloud) or the separate keys. */
function credentials() {
  const match = cloudinary.url.match(CLOUDINARY_URL_PATTERN)
  if (match) return { apiKey: match[1], apiSecret: match[2], cloudName: match[3] }
  return { apiKey: cloudinary.apiKey, apiSecret: cloudinary.apiSecret, cloudName: cloudinary.cloudName }
}

/**
 * Cloudinary's signing rule (no SDK): SHA-1 of the alphabetically sorted
 * `key=value` pairs of every other parameter, followed by the API secret.
 */
function signature(params, apiSecret) {
  const toSign =
    Object.keys(params)
      .sort()
      .map((key) => `${key}=${params[key]}`)
      .join('&') + apiSecret
  return crypto.createHash('sha1').update(toSign).digest('hex')
}

/** Signed call to the Cloudinary REST API (`image/upload`, `image/destroy`). */
async function cloudinaryRequest(endpoint, { params, file }) {
  const { apiKey, apiSecret, cloudName } = credentials()
  const signedParams = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) }
  const form = new FormData()
  if (file) form.set('file', new Blob([file.buffer], { type: file.mimetype }), file.name)
  for (const [key, value] of Object.entries({
    ...signedParams,
    api_key: apiKey,
    signature: signature(signedParams, apiSecret),
  })) {
    form.set(key, value)
  }

  let response
  try {
    response = await fetch(`${CLOUDINARY_API}/${cloudName}/image/${endpoint}`, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(20_000),
    })
  } catch (error) {
    throw new Error(
      error.name === 'TimeoutError'
        ? 'Cloudinary did not answer within 20 seconds'
        : `Cloudinary is unreachable (${error.cause?.code ?? error.message})`,
    )
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok || data?.error) {
    const detail = data?.error?.message ?? data?.message
    throw new Error(
      typeof detail === 'string'
        ? detail
        : detail
          ? JSON.stringify(detail)
          : `Cloudinary ${endpoint} failed (HTTP ${response.status})`,
    )
  }
  return data
}

async function uploadToCloudinary({ buffer, mimetype, filename, folder = PROOF_FOLDER }) {
  // The random prefix keeps the public link of a proof unguessable.
  const name = filename.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9-]/g, '-').slice(-60)
  const publicId = `${crypto.randomBytes(6).toString('hex')}-${Date.now().toString(36)}-${name}`
  const data = await cloudinaryRequest('upload', {
    params: { folder, public_id: publicId },
    file: { buffer, mimetype, name: filename },
  })
  if (typeof data.secure_url !== 'string') {
    throw new Error('Cloudinary returned no URL for the uploaded image')
  }
  return { provider: 'cloudinary', path: data.secure_url, publicId: data.public_id }
}

const PRODUCT_FOLDER = 'weber-store/products'
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

/** Thrown when an admin image (product / application picture) cannot be stored. */
export class ImageUploadError extends Error {
  constructor(message, status = 502) {
    super(message)
    this.name = 'ImageUploadError'
    this.status = status
  }
}

/** Uploads a product or application image to Cloudinary and returns its public URL. */
export async function uploadImage({ buffer, mimetype, filename }) {
  if (storageStatus().mode !== 'cloudinary') {
    throw new ImageUploadError(
      'Images are stored on Cloudinary, but its keys are not set on the server (CLOUDINARY_*).',
      503,
    )
  }
  if (!IMAGE_TYPES.has(mimetype)) {
    throw new ImageUploadError('Images must be JPG, PNG or WebP.', 415)
  }
  try {
    const { path: url, publicId } = await uploadToCloudinary({
      buffer,
      mimetype,
      filename,
      folder: PRODUCT_FOLDER,
    })
    return { url, publicId }
  } catch (error) {
    throw new ImageUploadError(
      error.name === 'TimeoutError' || /unreachable|did not answer/i.test(error.message)
        ? 'Cloudinary did not answer — please try again.'
        : error.message,
    )
  }
}

/**
 * Stores a customer's payment screenshot. Once Cloudinary is configured the file
 * goes there and nowhere else: a failed upload is reported to the customer rather
 * than quietly written to this server's disk, which disappears on most hosts.
 * Only an unconfigured (development) server keeps files in backend/uploads.
 */
export async function storeProof({ buffer, mimetype, filename, orderReference }) {
  const base = { filename, mimetype, size: buffer.length, orderReference }
  const status = storageStatus()
  if (status.mode === 'misconfigured') throw new ProofStorageError(status.problem, 503)
  if (status.mode === 'cloudinary') {
    try {
      return { ...base, ...(await uploadToCloudinary({ buffer, mimetype, filename })) }
    } catch (error) {
      throw new ProofStorageError(error.message)
    }
  }
  await fs.mkdir(uploadDir, { recursive: true })
  const filePath = path.join(uploadDir, filename)
  await fs.writeFile(filePath, buffer)
  return { ...base, provider: 'local', path: filePath }
}

/** Removes a Cloudinary-hosted file (payment proof or product picture) by public id. Local files are left alone. */
export async function deleteCloudinaryImage(publicId) {
  if (!publicId || storageStatus().mode !== 'cloudinary') return
  return cloudinaryRequest('destroy', { params: { public_id: publicId, invalidate: '1' } })
}

/** Removes a Cloudinary-stored proof. Local files are left alone. */
export async function deleteProof(publicId) {
  return deleteCloudinaryImage(publicId)
}
