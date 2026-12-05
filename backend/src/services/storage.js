import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { env } from '../config/env.js'
import { uploadDir } from '../config/paths.js'

const { cloudinary } = env

export const cloudinaryConfigured = () =>
  Boolean(cloudinary.url || (cloudinary.cloudName && cloudinary.apiKey && cloudinary.apiSecret))

/** Credentials from CLOUDINARY_URL (cloudinary://key:secret@cloud) or the separate keys. */
function credentials() {
  const match = cloudinary.url.match(/cloudinary:\/\/([^:]+):([^@]+)@(.+)/)
  if (match) return { apiKey: match[1], apiSecret: match[2], cloudName: match[3] }
  return { apiKey: cloudinary.apiKey, apiSecret: cloudinary.apiSecret, cloudName: cloudinary.cloudName }
}

/**
 * Signed image upload to the Cloudinary REST API (no SDK). The signature is the
 * SHA-1 of the alphabetically sorted parameters followed by the API secret.
 */
async function uploadToCloudinary({ buffer, mimetype, filename, folder }) {
  const { apiKey, apiSecret, cloudName } = credentials()
  const params = {
    folder,
    public_id: `${Date.now()}-${filename.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9-]/g, '-').slice(-60)}`,
    timestamp: String(Math.floor(Date.now() / 1000)),
  }
  const toSign =
    Object.keys(params)
      .sort()
      .map((key) => `${key}=${params[key]}`)
      .join('&') + apiSecret
  const signature = crypto.createHash('sha1').update(toSign).digest('hex')

  const form = new FormData()
  form.set('file', new Blob([buffer], { type: mimetype }), filename)
  for (const [key, value] of Object.entries({ ...params, api_key: apiKey, signature })) {
    form.set(key, value)
  }
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(20_000),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data?.error?.message || `Cloudinary upload failed (${response.status})`)
  }
  // `path` holds the Cloudinary URL for provider "cloudinary" (the local file path otherwise).
  return { provider: 'cloudinary', path: data.secure_url, publicId: data.public_id }
}

/**
 * Stores a payment proof screenshot. Uses Cloudinary when it is configured,
 * otherwise (or if Cloudinary is unreachable) the local `backend/uploads` folder.
 */
export async function storeProof({ buffer, mimetype, filename, orderReference }) {
  const base = { filename, mimetype, size: buffer.length, orderReference }
  if (cloudinaryConfigured()) {
    try {
      return {
        ...base,
        ...(await uploadToCloudinary({ buffer, mimetype, filename, folder: 'weber-store/payment-proofs' })),
      }
    } catch (error) {
      console.error('[storage] Cloudinary upload failed — saving locally instead:', error.message)
    }
  }
  await fs.mkdir(uploadDir, { recursive: true })
  const filePath = path.join(uploadDir, filename)
  await fs.writeFile(filePath, buffer)
  return { ...base, provider: 'local', path: filePath }
}
