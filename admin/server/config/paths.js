/* Mirrored from backend/src/config/paths.js — do not edit here.
   Change the file in backend/src and run `npm run sync:admin-server` (in backend/). */

import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

/** backend/src/config */
const here = path.dirname(fileURLToPath(import.meta.url))

/** Project root (the Next.js app). The frontend and backend live in one repo. */
export const projectRoot = path.resolve(here, '../../..')
export const frontendSrc = path.join(projectRoot, 'frontend', 'src')
export const frontendSrcUrl = `${pathToFileURL(frontendSrc).href}/`
export const backendRoot = path.resolve(here, '../..')
export const uploadDir = path.join(backendRoot, 'uploads')
/** Production build of the admin portal (admin/), served by the API at /admin. */
export const adminDist = path.join(projectRoot, 'admin', 'dist')
