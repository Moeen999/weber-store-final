// Copies the storefront modules the store API uses (catalogue, prices, validation)
// into backend/storefront/, so backend/ runs on its own — on Vercel, where a
// deployment contains only backend/, and on any other host.
//
//   npm run sync:storefront     (also runs by itself before `npm run dev` / `npm start`)
//
// The storefront's files stay the single source: edit them in frontend/src, then run
// this. The copies are plain JavaScript with relative imports ending in ".js", so
// plain Node loads them everywhere and nothing has to be compiled at deploy time.
// When frontend/ is not next to backend/ (during a deployment), nothing is generated
// and the committed copies are used.
import fs from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const source = path.resolve(backendRoot, '..', 'frontend', 'src')
const target = path.join(backendRoot, 'storefront')

/** Storefront modules the API imports (paths under frontend/src) — see src/shared/index.js. */
const ENTRY_MODULES = [
  'data/catalogue.ts',
  'data/catalogue-groups.ts',
  'data/product-details.ts',
  'data/product-images.ts',
  'lib/reseller-pricing.ts',
  'lib/review-types.ts',
  'lib/review-validation.ts',
  'lib/reseller-validation.ts',
]

const keepCommittedCopies = (reason) => {
  console.log(`[sync-storefront] ${reason} — using the committed copies in storefront/.`)
  process.exit(0)
}

if (!fs.existsSync(path.join(source, ENTRY_MODULES[0]))) {
  keepCommittedCopies('frontend/ is not next to backend/')
}
if (typeof stripTypeScriptTypes !== 'function') {
  keepCommittedCopies('this Node.js version cannot convert the storefront files')
}

const toPosix = (value) => value.split(path.sep).join('/')
/** Where a storefront file ends up in storefront/ (TypeScript in, JavaScript out). */
const outputPathOf = (sourcePath) => sourcePath.replace(/\.tsx?$/, '.js').replace(/\.mts$/, '.mjs')

const SUFFIXES = ['', '.ts', '.tsx', '/index.ts', '/index.tsx']

/** Resolves a relative or `@/` import to a file under frontend/src (returned as a path below it). */
function resolveModule(specifier, importer) {
  const base = specifier.startsWith('@/')
    ? path.join(source, specifier.slice(2))
    : path.resolve(path.dirname(path.join(source, importer)), specifier)
  for (const suffix of SUFFIXES) {
    const file = base + suffix
    if (fs.existsSync(file) && fs.statSync(file).isFile()) return toPosix(path.relative(source, file))
  }
  throw new Error(`Cannot resolve "${specifier}" imported by frontend/src/${importer}`)
}

// `… from 'x'`, `import 'x'`, `import('x')` — only paths inside the storefront are rewritten.
const IMPORT = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)(['"])((?:@\/|\.{1,2}\/)[^'"]*)\2/g

const queue = [...ENTRY_MODULES]
const seen = new Set()
const outputs = new Map()
while (queue.length) {
  const relative = toPosix(queue.shift())
  if (seen.has(relative)) continue
  seen.add(relative)
  let code = fs.readFileSync(path.join(source, relative), 'utf8')
  code = code.replace(IMPORT, (whole, lead, quote, specifier) => {
    const dependency = resolveModule(specifier, relative)
    if (!seen.has(dependency)) queue.push(dependency)
    let rewritten = path.posix.relative(path.posix.dirname(outputPathOf(relative)), outputPathOf(dependency))
    if (!rewritten.startsWith('.')) rewritten = `./${rewritten}`
    return `${lead}${quote}${rewritten}${quote}`
  })
  outputs.set(
    outputPathOf(relative),
    `// Generated from frontend/src/${relative} by \`npm run sync:storefront\` — edit the storefront's file, not this one.\n${stripTypeScriptTypes(code, { mode: 'strip' })}`,
  )
}

const changed = []
for (const [relative, code] of outputs) {
  const file = path.join(target, ...relative.split('/'))
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === code) continue
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, code)
  changed.push(relative)
}

// Copies of modules the API no longer imports.
const removeStale = (directory) => {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      removeStale(file)
      if (fs.readdirSync(file).length === 0) fs.rmdirSync(file)
    } else if (!outputs.has(toPosix(path.relative(target, file)))) {
      fs.unlinkSync(file)
      changed.push(`${toPosix(path.relative(target, file))} (removed)`)
    }
  }
}
if (fs.existsSync(target)) removeStale(target)

console.log(
  changed.length
    ? `[sync-storefront] storefront/ updated (${outputs.size} files): ${changed.join(', ')}`
    : `[sync-storefront] storefront/ is in step with frontend/src (${outputs.size} files)`,
)
