/**
 * Customer-panel integration test.
 *
 *   npm run smoke:customer
 *
 * Mounts the REAL Customer page in jsdom, pointed at the running API, signed in
 * as the demo customer. Verifies the panel actually renders live data instead of
 * the old "Coming in Phase 4" placeholder.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'

const here = dirname(fileURLToPath(import.meta.url))
const frontendRoot = join(here, '..')
const API_ROOT = process.env.SMOKE_API_URL || 'http://localhost:8000'
const API = `${API_ROOT}/api`

// ---- sign in first, so the page has a token -------------------------------
const loginRes = await fetch(`${API}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'customer@supporthub.dev', password: 'Password@123' }),
})
if (!loginRes.ok) {
  console.error(`❌ Could not sign in (${loginRes.status}). Is the API running at ${API}?`)
  process.exit(1)
}
const { access_token } = await loginRes.json()

// ---- build a bundle with an absolute API base -----------------------------
const outfile = join(mkdtempSync(join(tmpdir(), 'supporthub-customer-')), 'bundle.cjs')
execFileSync(
  join(frontendRoot, 'node_modules/.bin/esbuild'),
  [
    join(here, 'smoke-customer-entry.jsx'),
    '--bundle',
    '--format=cjs',
    '--platform=node',
    '--jsx=automatic',
    '--loader:.css=empty',
    `--define:import.meta.env={"VITE_API_URL":"${API}"}`,
    `--outfile=${outfile}`,
    '--log-level=error',
  ],
  { stdio: 'inherit', cwd: frontendRoot },
)

// ---- jsdom environment ----------------------------------------------------
const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
  url: 'http://localhost:5173/',
  pretendToBeVisual: true,
})

globalThis.window = dom.window
globalThis.document = dom.window.document
globalThis.HTMLElement = dom.window.HTMLElement
globalThis.HTMLInputElement = dom.window.HTMLInputElement
globalThis.HTMLTextAreaElement = dom.window.HTMLTextAreaElement
globalThis.Node = dom.window.Node
globalThis.Event = dom.window.Event
globalThis.CustomEvent = dom.window.CustomEvent
globalThis.getComputedStyle = dom.window.getComputedStyle
globalThis.localStorage = dom.window.localStorage
globalThis.IS_REACT_ACT_ENVIRONMENT = false

// Silence React's act()/future-flag noise — not failures here
const realError = console.error
console.error = (...args) => {
  const first = typeof args[0] === 'string' ? args[0] : ''
  if (first.includes('not wrapped in act') || first.includes('React Router Future Flag')) return
  realError(...args)
}

dom.window.localStorage.setItem('supporthub_token', access_token)

const { mountCustomer } = await import(outfile)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const text = () => document.getElementById('root').textContent || ''

let failures = 0
const check = (name, ok, extra = '') => {
  console.log(`${ok ? '  ✅' : '  ❌'} ${name}${ok ? '' : ` — ${extra}`}`)
  if (!ok) failures++
}

/** Wait until `predicate()` is true or the timeout expires. */
async function waitFor(predicate, timeout = 6000, interval = 100) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    if (predicate()) return true
    await sleep(interval)
  }
  return false
}

// ---- mount -----------------------------------------------------------------
mountCustomer()

const rendered = await waitFor(() => text().includes('Customer Panel'))
check('Customer panel renders (no more "Coming in Phase 4")', rendered, text().slice(0, 120))
check('the old placeholder text is gone', !text().includes('Coming in Phase 4'))

// ---- live data -------------------------------------------------------------
const statsLoaded = await waitFor(() => /Open/.test(text()) && /\d/.test(text()))
check('summary cards load from the API', statsLoaded)

const chatReady = await waitFor(() => text().includes('SupportHub AI'))
check('AI assistant chat window is mounted', chatReady)
check('suggestion prompts are offered', text().includes('How long does a refund take?'))

// ---- tickets tab -----------------------------------------------------------
const ticketsTab = [...document.querySelectorAll('button')].find((b) =>
  b.textContent.includes('My Tickets'),
)
check('"My Tickets" tab exists', !!ticketsTab)
ticketsTab?.click()

const ticketsLoaded = await waitFor(() => /TKT-\d{4}/.test(text()))
check('tickets from the API are listed', ticketsLoaded, text().slice(0, 200))

const newTicketButton = [...document.querySelectorAll('button')].find((b) =>
  b.textContent.includes('New ticket'),
)
check('"New ticket" button is available', !!newTicketButton)
newTicketButton?.click()
const formVisible = await waitFor(() => text().includes('Create a support ticket'))
check('ticket creation form opens', formVisible)

// ---- rating UI -------------------------------------------------------------
const ticketCard = [...document.querySelectorAll('button')].find((b) =>
  /TKT-\d{4}/.test(b.textContent),
)
check('a ticket card is clickable', !!ticketCard)
ticketCard?.click()
const detailOpen = await waitFor(() => text().includes('Back to tickets'))
check('ticket detail opens with its thread', detailOpen)

const hasRatingSection =
  text().includes('Rate this support experience') || text().includes('once support marks it as resolved')
check('rating section appears for resolved tickets (or a clear hint otherwise)', hasRatingSection)

// ---- API-level behaviours the UI depends on --------------------------------
const createRes = await fetch(`${API}/tickets`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access_token}` },
  body: JSON.stringify({
    subject: 'Smoke test: double charge',
    description:
      'I have been charged twice and nobody replies. This is unacceptable, I need a refund immediately.',
  }),
})
const created = createRes.ok ? await createRes.json() : {}
check('creating a ticket returns 201', createRes.status === 201, `got ${createRes.status}`)
check('AI categorised it as billing', created.category === 'billing', created.category)
check('AI raised the priority to high', created.priority === 'high', created.priority)
check('AI detected negative sentiment', created.sentiment === 'negative', created.sentiment)

const ratingRes = await fetch(`${API}/tickets/${created.id}/rating`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access_token}` },
  body: JSON.stringify({ rating: 5 }),
})
check('rating an unresolved ticket is blocked', ratingRes.status === 400, `got ${ratingRes.status}`)

const chatRes = await fetch(`${API}/conversations`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access_token}` },
  body: JSON.stringify({ first_message: 'how long does a refund take?' }),
})
const chat = chatRes.ok ? await chatRes.json() : {}
check('AI assistant answers from the knowledge base', chatRes.status === 201, `got ${chatRes.status}`)
check(
  'the answer cites a knowledge-base source',
  Array.isArray(chat.sources) && chat.sources.length > 0,
  JSON.stringify(chat.sources),
)

console.log(
  failures === 0
    ? '\n✅ All customer-panel checks passed.\n'
    : `\n❌ ${failures} check(s) failed.\n`,
)
process.exit(failures === 0 ? 0 : 1)
