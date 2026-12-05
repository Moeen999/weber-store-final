// Dev-only helper: prints, for every TS/TSX file in src/, the files that import it.
// Usage: node import-graph.mjs <projectRoot> [comma-separated files to treat as deleted]
import fs from 'node:fs'
import path from 'node:path'

const root = process.argv[2]
const removed = new Set((process.argv[3] ?? '').split(',').filter(Boolean))
const src = path.join(root, 'src')
const rel = (p) => path.relative(root, p).replace(/\\/g, '/')

const files = []
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === '.figma') continue
      walk(p)
    } else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) files.push(p)
  }
}
walk(src)

const resolveFile = (from, spec) => {
  let base
  if (spec.startsWith('@/')) base = path.join(src, spec.slice(2))
  else if (spec.startsWith('.')) base = path.resolve(path.dirname(from), spec)
  else return null
  for (const cand of [base, `${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), path.join(base, 'index.tsx')]) {
    if (fs.existsSync(cand) && fs.statSync(cand).isFile()) return cand
  }
  return null
}

const importers = new Map(files.map((f) => [f, []]))
const re = /(?:import|export)\s+(?:type\s+)?(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g
for (const f of files) {
  if (removed.has(rel(f))) continue
  for (const m of fs.readFileSync(f, 'utf8').matchAll(re)) {
    const target = resolveFile(f, m[1] || m[2])
    if (target && importers.has(target) && !removed.has(rel(target))) importers.get(target).push(f)
  }
}

const only = process.argv[4]
for (const [f, list] of importers) {
  if (only === '--orphans' && list.length) continue
  console.log(`${rel(f)} <= ${list.length ? [...new Set(list)].map(rel).join(' ') : 'NONE'}`)
}
