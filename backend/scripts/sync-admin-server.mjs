// Keeps the admin server in step with the store backend. Both services use the
// same database, so the files that describe it (models) and the small helpers
// around it must be the same on both sides — this script makes them so.
//
//   npm run sync:admin-server            copy them into ../admin/server (+ data/artwork.json)
//   npm run sync:admin-server -- --check report differences without writing anything
//
// The admin server is deployed on its own (Vercel), so the copies are committed.
// Run this whenever one of the files below changes in backend/src.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { productImageAssets } from '../src/shared/index.js'

const backendSrc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src')
const adminServer = path.resolve(backendSrc, '..', '..', 'admin', 'server')
const checkOnly = process.argv.includes('--check')

/** Files the admin server needs unchanged. */
const SHARED_FILES = [
  'config/env.js',
  'config/paths.js',
  'config/db.js',
  'middleware/error.js',
  'middleware/auth.js',
  'lib/auth.js',
  'lib/email.js',
  'lib/rateLimit.js',
  'lib/request.js',
  'lib/telegram.js',
  'models/Admin.js',
  'models/Order.js',
  'models/PaymentAuditEvent.js',
  'models/PaymentSettings.js',
  'models/PaymentSubmission.js',
  'models/Product.js',
  'models/Reseller.js',
  'models/ResellerBulkRequest.js',
  'models/Review.js',
  'services/alerts.js',
  'services/storage.js',
]

const HEADER =
  '/* Mirrored from backend/src/%s — do not edit here.\n' +
  '   Change the file in backend/src and run `npm run sync:admin-server` (in backend/). */\n\n'

let differences = 0

for (const relativePath of SHARED_FILES) {
  const source = fs.readFileSync(path.join(backendSrc, relativePath), 'utf8')
  const expected = HEADER.replace('%s', relativePath) + source
  const target = path.join(adminServer, relativePath)
  const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : null
  if (current === expected) continue
  differences += 1
  console.log(`${checkOnly ? 'differs' : 'synced'}  server/${relativePath}`)
  if (!checkOnly) {
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, expected)
  }
}

// The store's built-in product artwork, so the inventory list can show a product's
// logo without the admin server having access to the storefront's code. Generated
// as a plain ES module — serverless bundlers trace static imports, but not
// dynamically required JSON files.
const artworkFile = path.join(adminServer, 'data', 'artwork.mjs')
const artwork =
  '// Generated from the storefront\'s product-image data — do not edit here.\n' +
  '// (backend/ → npm run sync:admin-server)\n\n' +
  `export const artworkAssets = ${JSON.stringify(productImageAssets, null, 2)}\n`
const currentArtwork = fs.existsSync(artworkFile) ? fs.readFileSync(artworkFile, 'utf8') : null
if (currentArtwork !== artwork) {
  differences += 1
  console.log(`${checkOnly ? 'differs' : 'synced'}  server/data/artwork.mjs`)
  if (!checkOnly) {
    fs.mkdirSync(path.dirname(artworkFile), { recursive: true })
    fs.writeFileSync(artworkFile, artwork)
  }
}

if (checkOnly && differences > 0) {
  console.error(`\n${differences} file(s) differ. Run: npm run sync:admin-server`)
  process.exit(1)
}
console.log(checkOnly ? 'admin server is in step with the backend' : `admin server synced (${SHARED_FILES.length + 1} files)`)
