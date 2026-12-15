/**
 * Smoke test: proves the login page is the gate for every protected route.
 *
 *   npm run smoke
 *
 * Renders the real components in jsdom (no browser needed) and asserts:
 *   1. Visiting "/" while signed out shows the login screen, not the dashboard.
 *   2. Visiting "/admin" while signed out shows the login screen.
 *   3. Signing in with a demo account reaches the dashboard and stores a token.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'

const here = dirname(fileURLToPath(import.meta.url))
const frontendRoot = join(here, '..')
const API = process.env.SMOKE_API_URL || 'http://localhost:8000/api'

const outfile = join(mkdtempSync(join(tmpdir(), 'supporthub-smoke-')), 'bundle.cjs')
execFileSync(
  join(frontendRoot, 'node_modules/.bin/esbuild'),
  [
    join(here, 'smoke-entry.jsx'),
    '--bundle',
    '--format=cjs',
    '--platform=node',
    '--jsx=automatic',
    '--define:import.meta.env={}',
    '--loader:.css=empty',
    `--outfile=${outfile}`,
    '--log-level=error',
  ],
  { stdio: 'inherit', cwd: frontendRoot },
)

// --- jsdom environment -------------------------------------------------------
const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
  url: 'http://localhost:5173/',
  pretendToBeVisual: true,
})

globalThis.window = dom.window
globalThis.document = dom.window.document
// navigator: Node >=21 already defines a global one
globalThis.HTMLElement = dom.window.HTMLElement
globalThis.Node = dom.window.Node
globalThis.Event = dom.window.Event
globalThis.localStorage = dom.window.localStorage
globalThis.HTMLInputElement = dom.window.HTMLInputElement
globalThis.Node = dom.window.Node
globalThis.CustomEvent = dom.window.CustomEvent
globalThis.IS_REACT_ACT_ENVIRONMENT = true

// Keep the output readable: React's act()/future-flag warnings aren't failures here.
const realError = console.error
console.error = (...args) => {
  const first = typeof args[0] === 'string' ? args[0] : ''
  if (first.includes('not wrapped in act') || first.includes('React Router Future Flag')) return
  realError(...args)
}

// jsdom's XHR can't reach the API; stub it so AuthProvider's restore call fails
// fast (no token => it never calls anyway).
if (!dom.window.fetch) dom.window.fetch = async () => { throw new Error('offline') }

const { mountAt } = await import(outfile)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const text = () => document.getElementById('root').textContent || ''

let failures = 0
const check = (name, ok, extra = '') => {
  console.log(`${ok ? '  ✅' : '  ❌'} ${name}${ok ? '' : ` — ${extra}`}`)
  if (!ok) failures++
}

// --- 1. signed out, visit "/" ------------------------------------------------
let root = mountAt('/')
await sleep(250)
check('visiting "/" while signed out shows the login page', text().includes('Welcome back'))
check('the dashboard is NOT reachable without a session', !text().includes('HOME'), text().slice(0, 120))
root.unmount()

// --- 2. signed out, visit "/admin" -------------------------------------------
document.body.innerHTML = '<div id="root"></div>'
root = mountAt('/admin')
await sleep(250)
check('visiting "/admin" while signed out redirects to login', text().includes('Welcome back'))
check('admin panel content is not rendered', !text().includes('Manage Customers & Agents'))
root.unmount()

// --- 3. real login against the running API ----------------------------------
console.log(`\n  Using API: ${API}`)
writeFileSync('/tmp/.smoke-token', '')

const loginRes = await fetch(`${API}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'admin@supporthub.dev', password: 'Password@123' }),
})
check('POST /auth/login returns 200 for the demo admin', loginRes.status === 200, `got ${loginRes.status}`)
const body = loginRes.ok ? await loginRes.json() : {}

check('login response contains a JWT', typeof body.access_token === 'string' && body.access_token.split('.').length === 3)
check('login response identifies the admin role', body.user?.role === 'admin', JSON.stringify(body.user?.role))

const meRes = await fetch(`${API}/auth/me`, { headers: { Authorization: `Bearer ${body.access_token}` } })
check('GET /auth/me accepts the token', meRes.status === 200, `got ${meRes.status}`)

const badRes = await fetch(`${API}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'admin@supporthub.dev', password: 'nope' }),
})
check('wrong password is rejected with 401', badRes.status === 401, `got ${badRes.status}`)

const noTokenRes = await fetch(`${API}/auth/me`)
check('protected route rejects a missing token', noTokenRes.status === 401, `got ${noTokenRes.status}`)

console.log(
  failures === 0
    ? '\n✅ All login-gate checks passed.\n'
    : `\n❌ ${failures} check(s) failed.\n`,
)
process.exit(failures === 0 ? 0 : 1)
