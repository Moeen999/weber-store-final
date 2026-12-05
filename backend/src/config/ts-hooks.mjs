// Node module resolve hook for the shared frontend modules:
//   - `@/…` path aliases   → <project>/src/…
//   - extension-less relative imports → tries .ts / .tsx / index.ts
// TypeScript itself is stripped natively by Node 24.
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { frontendSrcUrl } from './paths.js'

const RESOLVABLE = new Set([
  'ERR_MODULE_NOT_FOUND',
  'ERR_UNSUPPORTED_DIR_IMPORT',
  'ERR_PACKAGE_PATH_NOT_EXPORTED',
  'ERR_INVALID_MODULE_SPECIFIER',
])

const firstExisting = (base) => {
  for (const suffix of ['', '.ts', '.tsx', '/index.ts', '/index.tsx']) {
    const url = base + suffix
    try {
      if (fs.statSync(fileURLToPath(url)).isFile()) return url
    } catch {
      /* keep looking */
    }
  }
  return null
}

export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context)
  } catch (err) {
    if (!RESOLVABLE.has(err?.code)) throw err
  }

  let base = null
  if (specifier.startsWith('@/')) base = frontendSrcUrl + specifier.slice(2)
  else if (specifier.startsWith('.') && context.parentURL) {
    base = new URL(specifier, context.parentURL).href
  }
  if (!base) throw new Error(`[backend] Unsupported import "${specifier}"`)

  const url = firstExisting(base)
  if (!url) throw new Error(`[backend] Cannot resolve shared module "${specifier}"`)
  return nextResolve(url, context)
}
