import path from 'node:path'
import { fileURLToPath } from 'node:url'

/** admin-backend/server/config */
const here = path.dirname(fileURLToPath(import.meta.url))

/** admin-backend/ */
export const backendRoot = path.resolve(here, '../..')
/** Local fallback folder for uploads — in production every picture goes to Cloudinary. */
export const uploadDir = path.join(backendRoot, 'uploads')
