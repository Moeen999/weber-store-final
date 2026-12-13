import path from 'node:path'
import { fileURLToPath } from 'node:url'

/** backend/src/config */
const here = path.dirname(fileURLToPath(import.meta.url))

/** backend/ */
export const backendRoot = path.resolve(here, '../..')
/** Local fallback folder for uploads — in production every screenshot goes to Cloudinary. */
export const uploadDir = path.join(backendRoot, 'uploads')
