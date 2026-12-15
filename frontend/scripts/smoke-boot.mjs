/**
 * Boot test — does the app start from index.html's real entry point?
 *
 *   npm run smoke:boot
 *
 * Bundles src/main.jsx exactly like the browser loads it, runs it in jsdom and
 * fails on ANY uncaught error. This catches the "blank preview" class of bug
 * (bad import, undefined global, crash during render) that page-level tests miss.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'

const here = dirname(fileURLToPath(import.meta.url))
const frontendRoot = join(here, '..')

const outfile = join(mkdtempSync(join(tmpdir(), 'supporthub-boot-')), 'bundle.cjs')
execFileSync(
  join(frontendRoot, 'node_modules/.bin/esbuild'),
  [
    join(frontendRoot, 'src/main.jsx'),
    '--bundle',
    '--format=cjs',
    '--platform=browser',
    '--jsx=automatic',
    '--loader:.css=empty',
    '--loader:.svg=dataurl',
    '--define:import.meta.env={"VITE_API_URL":"/api"}',
    '--define:__BUILD_ID__="boot-test"',
    `--outfile=${outfile}`,
    '--log-level=error',
  ],
  { stdio: 'inherit', cwd: frontendRoot },
)

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
  url: 'http://localhost:5173/',
  pretendToBeVisual: true,
})

const errors = []
dom.window.addEventListener('error', (e) => errors.push(e.message || String(e.error)))
const origError = console.error
console.error = (...args) => {
  const first = typeof args[0] === 'string' ? args[0] : ''
  if (first.includes('not wrapped in act') || first.includes('React Router Future Flag')) return
  errors.push(args.map(String).join(' '))
  origError(...args)
}

globalThis.window = dom.window
globalThis.document = dom.window.document
globalThis.HTMLElement = dom.window.HTMLElement
globalThis.Node = dom.window.Node
globalThis.Event = dom.window.Event
globalThis.CustomEvent = dom.window.CustomEvent
globalThis.localStorage = dom.window.localStorage
globalThis.XMLHttpRequest = dom.window.XMLHttpRequest
globalThis.getComputedStyle = dom.window.getComputedStyle
globalThis.IS_REACT_ACT_ENVIRONMENT = false

const documentEl = dom.window.document

let failures = 0
const check = (name, ok, extra = '') => {
  console.log(`${ok ? '  ✅' : '  ❌'} ${name}${ok ? '' : ` — ${extra}`}`)
  if (!ok) failures++
}

let threw = null
try {
  await import(outfile)
} catch (err) {
  threw = err
}

await new Promise((r) => setTimeout(r, 600))

const text = documentEl.getElementById('root')?.textContent || ''

check('main.jsx runs without throwing', threw === null, threw && threw.message)
check('no uncaught errors during boot', errors.length === 0, errors[0])
check('the app rendered something into #root', text.trim().length > 0, `text=${text.slice(0, 80)}`)
check('the login page is the first screen', text.includes('Welcome back'), text.slice(0, 120))
check('the brand renders', text.includes('SupportHub'))

// The build stamp proves the running bundle is current
check('build stamp is rendered', text.includes('boot-test'))

console.log(
  failures === 0 ? '\n✅ App boots cleanly.\n' : `\n❌ ${failures} check(s) failed.\n`,
)
process.exit(failures === 0 ? 0 : 1)
