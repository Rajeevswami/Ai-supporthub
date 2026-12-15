import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { homePathForRole } from '../utils/roles.js'
import { apiErrorMessage, tokenStore } from '../services/api.js'

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@supporthub.dev', role: 'Full control' },
  { label: 'Agent', email: 'agent@supporthub.dev', role: 'Support desk' },
  { label: 'Customer', email: 'customer@supporthub.dev', role: 'End user' },
]
const DEMO_PASSWORD = 'Password@123'

const FEATURES = [
  'AI answers grounded in your knowledge base',
  'Smart ticket classification & priority',
  'Human handover the moment it matters',
]

export default function Login() {
  const { login, register, user, loading: sessionLoading, notice, clearNotice } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [form, setForm] = useState({ full_name: '', email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Already signed in? Skip the login screen.
  useEffect(() => {
    if (!sessionLoading && user) {
      navigate(homePathForRole(user.role), { replace: true })
    }
  }, [user, sessionLoading, navigate])

  const update = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
    if (error) setError('')
  }

  const switchMode = (next) => {
    setMode(next)
    setError('')
  }

  const fillDemo = (email) => {
    setMode('login')
    setForm({ full_name: '', email, password: DEMO_PASSWORD })
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const account =
        mode === 'login'
          ? await login(form.email.trim(), form.password)
          : await register({
              full_name: form.full_name.trim(),
              email: form.email.trim(),
              password: form.password,
            })

      const redirectTo = location.state?.from
      navigate(redirectTo || homePathForRole(account.role), { replace: true })
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not sign you in. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  const inputCls =
    'w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10'

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Brand panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-indigo-700 p-12 text-white lg:flex lg:w-[45%]">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10" />
        <div className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-white/5" />

        <div className="relative">
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-lg font-bold text-brand-600">AI</span>
            <span className="text-xl font-bold tracking-tight">SupportHub</span>
          </div>

          <h1 className="mt-14 text-4xl font-extrabold leading-tight">
            Support that answers
            <br /> before the customer waits.
          </h1>
          <p className="mt-4 max-w-sm text-brand-50/90">
            One platform for customers, agents and admins — powered by an AI assistant that
            actually knows your documentation.
          </p>

          <ul className="mt-8 space-y-3">
            {FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-3 text-sm text-brand-50">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 text-[11px]">✓</span>
                {f}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-brand-100/70">
          React · FastAPI · MySQL · LangChain RAG · Ollama
        </p>
      </aside>

      {/* Form panel */}
      <main className="flex w-full flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500 text-lg font-bold text-white">AI</span>
            <span className="text-xl font-bold tracking-tight">
              Support<span className="text-brand-500">Hub</span>
            </span>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {mode === 'login'
              ? 'Sign in to reach your dashboard.'
              : 'Customers can sign up instantly — no approval needed.'}
          </p>

          {/* Mode switch */}
          <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            {[
              { id: 'login', label: 'Sign in' },
              { id: 'register', label: 'Create account' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchMode(tab.id)}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  mode === tab.id ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {notice && !error && (
            <div className="mt-6 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <span aria-hidden>⚠️</span>
              <span className="flex-1">{notice}</span>
              <button type="button" onClick={clearNotice} className="font-semibold underline">
                dismiss
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="full_name" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Full name
                </label>
                <input
                  id="full_name"
                  type="text"
                  autoComplete="name"
                  required
                  minLength={2}
                  value={form.full_name}
                  onChange={update('full_name')}
                  placeholder="Rahul Sharma"
                  className={inputCls}
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={update('email')}
                placeholder="you@company.com"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  minLength={mode === 'register' ? 8 : undefined}
                  value={form.password}
                  onChange={update('password')}
                  placeholder={mode === 'register' ? 'At least 8 characters' : '••••••••'}
                  className={`${inputCls} pr-16`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 hover:text-slate-700"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {mode === 'register' && (
                <p className="mt-1.5 text-xs text-slate-500">
                  New accounts are created as <strong>customers</strong>. Agent and admin accounts
                  are issued by an administrator.
                </p>
              )}
            </div>

            {error && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-brand-600 px-4 py-3 font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? 'Please wait…'
                : mode === 'login'
                  ? 'Sign in'
                  : 'Create account'}
            </button>
          </form>

          {/* Demo accounts */}
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Demo accounts — password {DEMO_PASSWORD}
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-left transition hover:border-brand-400 hover:bg-brand-50"
                >
                  <span className="block text-sm font-semibold text-slate-800">{acc.label}</span>
                  <span className="block text-[11px] text-slate-500">{acc.role}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-slate-400">
              Click a card to fill the form, then press Sign in.
            </p>
          </div>

          <p className="mt-6 text-center text-[11px] text-slate-400">
            build {typeof __BUILD_ID__ !== 'undefined' ? __BUILD_ID__ : 'dev'}
            {tokenStore.storageBlocked() ? ' · storage blocked — session kept in memory' : ''}
          </p>
        </div>
      </main>
    </div>
  )
}
