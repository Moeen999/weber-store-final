// Runs both halves of the admin portal for development:
//   the API server on :5001 (node --watch, restarts on changes)
//   the portal UI on :3001 (Vite, proxies /api to the server)
//   npm run dev        inside admin/
import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
const children = []
let shuttingDown = false

const run = (name, args, extraEnv = {}) => {
  const child = spawn(process.execPath, args, {
    cwd: root,
    env: { ...process.env, ...extraEnv },
    stdio: ['ignore', 'inherit', 'inherit'],
  })
  child.on('exit', (code) => {
    console.log(`\n[${name}] stopped — shutting the other one down too.`)
    stop(code ?? 0)
  })
  children.push(child)
}

const stop = (code = 0) => {
  if (shuttingDown) return
  shuttingDown = true
  for (const child of children) child.kill()
  process.exitCode = code
}

run('api', ['--watch', 'server/server.js'], { PORT: '5001' })
run('portal', [path.join('node_modules', 'vite', 'bin', 'vite.js'), '--port', '3001', '--strictPort'])

process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
