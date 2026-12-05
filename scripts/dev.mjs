// Starts the API (backend/, http://localhost:5000) and the storefront
// (frontend/, http://localhost:3000) together — `npm run dev` from the repo root.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const isWindows = process.platform === 'win32'
const targets = [
  { name: 'backend', color: '\x1b[36m', cwd: path.join(root, 'backend') },
  { name: 'frontend', color: '\x1b[35m', cwd: path.join(root, 'frontend') },
]
const children = []
let stopping = false

/** Reminds about the one key the API cannot start properly without. */
const warnAboutEnv = () => {
  const envFile = path.join(root, 'backend', '.env')
  if (!fs.existsSync(envFile)) {
    console.warn(
      '\n[setup] backend/.env is missing — copy backend/.env.example to backend/.env and add MONGODB_URI.\n',
    )
    return
  }
  const uri = fs
    .readFileSync(envFile, 'utf8')
    .match(/^MONGODB_URI=(.*)$/m)?.[1]
    ?.trim()
    .replace(/^["']|["']$/g, '')
  if (!uri) {
    console.warn(
      '\n[setup] MONGODB_URI is empty in backend/.env — orders, payments, resellers and reviews will answer 503 until you add your Atlas connection string.\n',
    )
  }
}

/** Kills every child process tree (npm → node), on any platform. */
const stopAll = () => {
  if (stopping) return
  stopping = true
  for (const child of children) {
    if (child.exitCode !== null || child.signalCode) continue
    if (isWindows) {
      spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' })
    } else {
      try {
        process.kill(-child.pid, 'SIGTERM')
      } catch {
        child.kill('SIGTERM')
      }
    }
  }
}

const start = ({ name, color, cwd }) => {
  // One command string (no args array) — avoids Node's DEP0190 shell warning.
  const child = spawn('npm run dev', {
    cwd,
    shell: true,
    detached: !isWindows, // own process group, so the whole tree can be stopped
    stdio: ['inherit', 'pipe', 'pipe'],
  })
  children.push(child)

  const prefix = `${color}[${name}]\x1b[0m `
  const pipe = (stream) =>
    stream.on('data', (chunk) => {
      for (const line of chunk.toString().split(/\r?\n/)) {
        if (line.trim()) console.log(prefix + line)
      }
    })
  pipe(child.stdout)
  pipe(child.stderr)

  child.on('error', (err) => console.error(`${prefix}could not start: ${err.message}`))
  child.on('exit', (code) => {
    console.log(`${prefix}stopped (exit code ${code})`)
    stopAll()
    setTimeout(() => process.exit(code ?? 1), 500)
  })
}

console.log('\nWeber Store — starting API (:5000) + storefront (:3000). Ctrl+C stops both.\n')
warnAboutEnv()
targets.forEach(start)

process.on('SIGINT', () => {
  stopAll()
  process.exit(0)
})
process.on('SIGTERM', () => {
  stopAll()
  process.exit(0)
})
