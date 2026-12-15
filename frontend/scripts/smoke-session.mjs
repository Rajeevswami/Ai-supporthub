/**
 * Session-survival regression test.
 *
 *   npm run smoke:session
 *
 * Reproduces the "login succeeds but every next request is 401" failure:
 * a browser where localStorage is unavailable (private mode, sandboxed iframe,
 * partitioned storage). The token must still travel with requests, because it
 * lives in memory and storage is only a best-effort mirror.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'

const here = dirname(fileURLToPath(import.meta.url))
const frontendRoot = join(here, '..')
const API_ROOT = process.env.SMOKE_API_URL || 'http://localhost:8000'

let failures = 0
const check = (name, ok, extra = '') => {
  console.log(`${ok ? '  ✅' : '  ❌'} ${name}${ok ? '' : ` — ${extra}`}`)
  if (!ok) failures++
}

// ---- bundle the real API client for the browser ---------------------------
const entry = join(mkdtempSync(join(tmpdir(), 'session-entry-')), 'entry.js')
writeFileSync(
  entry,
  `export * from ${JSON.stringify(join(frontendRoot, 'src/services/api.js'))}`,
)

const outfile = join(mkdtempSync(join(tmpdir(), 'session-')), 'bundle.cjs')
execFileSync(
  join(frontendRoot, 'node_modules/.bin/esbuild'),
  [
    entry,
    '--bundle',
    '--format=cjs',
    '--platform=browser',
    `--define:import.meta.env={"VITE_API_URL":"${API_ROOT}/api"}`,
    `--outfile=${outfile}`,
    '--log-level=error',
  ],
  { stdio: 'inherit', cwd: frontendRoot },
)

// ---- jsdom with a BROKEN localStorage (this is the bug scenario) ----------
const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'http://localhost:5173/login',
  pretendToBeVisual: true,
})

const blocked = () => {
  throw new dom.window.DOMException('The operation is insecure.', 'SecurityError')
}
Object.defineProperty(dom.window, 'localStorage', { get: blocked })

globalThis.window = dom.window
globalThis.document = dom.window.document
globalThis.XMLHttpRequest = dom.window.XMLHttpRequest
globalThis.FormData = dom.window.FormData
globalThis.CustomEvent = dom.window.CustomEvent

Object.defineProperty(globalThis, 'localStorage', { get: blocked, configurable: true })

const imported = await import(outfile)
const api = imported.tokenStore ? imported : imported.default

console.log('\n  Scenario: localStorage throws on every access\n')

check('storage is genuinely blocked', api.tokenStore.storageBlocked())

let loginOk = false
let token = ''
try {
  const data = await api.loginRequest('customer@supporthub.dev', 'Password@123')
  loginOk = !!data.access_token
  token = data.access_token
} catch (err) {
  console.log('    login error:', err.message)
}
check('login still succeeds while storage is blocked', loginOk)

api.tokenStore.set(token)
check('token is readable from memory after being stored', api.tokenStore.get() === token)

try {
  const stats = await api.ticketsApi.stats()
  check('authenticated request after login returns 200 (not 401)', typeof stats.total === 'number')
} catch (err) {
  check(
    'authenticated request after login returns 200 (not 401)',
    false,
    `${err.response?.status} ${JSON.stringify(err.response?.data)}`,
  )
}

try {
  const conversations = await api.chatApi.list()
  check('second authenticated request also works', Array.isArray(conversations))
} catch (err) {
  check('second authenticated request also works', false, `${err.response?.status}`)
}

// A dead token must clear the session and tell the UI why
let eventReason = null
dom.window.addEventListener('auth:unauthorized', (e) => {
  eventReason = e.detail?.reason
})
api.tokenStore.set('definitely.not.a.valid.jwt')
try {
  await api.ticketsApi.stats()
} catch {
  /* expected */
}
await new Promise((r) => setTimeout(r, 50))
check('an invalid token clears the session and reports a reason', eventReason !== null, String(eventReason))

console.log(
  failures === 0 ? '\n✅ Session survives blocked storage.\n' : `\n❌ ${failures} check(s) failed.\n`,
)
process.exit(failures === 0 ? 0 : 1)
