// Checks the Cloudinary keys in backend/.env end to end: uploads a 1×1 test image
// through the same code the payment page uses, then deletes it again.
//
//   cd backend && npm run check:cloudinary
import { deleteProof, storageStatus, storeProof } from '../src/services/storage.js'

const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
)

const status = storageStatus()
if (status.mode !== 'cloudinary') {
  console.error(
    status.mode === 'local'
      ? 'Cloudinary is not configured. Fill CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in backend/.env.'
      : `Cloudinary is misconfigured. ${status.problem} (backend/.env)`,
  )
  process.exit(1)
}

try {
  const stored = await storeProof({
    buffer: PNG_1X1,
    mimetype: 'image/png',
    filename: 'connection-check.png',
    orderReference: 'CHECK',
  })
  console.log(`OK - test image uploaded to Cloudinary: ${stored.path}`)
  await deleteProof(stored.publicId)
  console.log('OK - test image deleted again. Payment screenshots are ready to go to Cloudinary.')
} catch (error) {
  console.error(`FAILED - ${error.message}`)
  console.error('Check the three Cloudinary values in backend/.env (no quotes, no extra spaces).')
  process.exit(1)
}
