import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchHealth } from '../services/api.js'

const panels = [
  {
    title: 'Customer Panel',
    path: '/customer',
    desc: 'Register, chat with AI assistant, create tickets, track status, rate support.',
    icon: '💬',
  },
  {
    title: 'Support Agent Panel',
    path: '/agent',
    desc: 'Real-time chat, reply suggestions, assign & resolve tickets, escalate.',
    icon: '🎧',
  },
  {
    title: 'Admin Panel',
    path: '/admin',
    desc: 'Manage users, knowledge base, analytics, AI performance & roles.',
    icon: '🛡️',
  },
]

const aiFeatures = [
  'AI Chatbot', 'Smart Knowledge Search (RAG)', 'Sentiment Analysis',
  'Smart Ticket Classification', 'Priority Detection', 'AI Reply Suggestions',
  'Human Handover', 'Conversation Summary',
]

export default function Home() {
  const [health, setHealth] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchHealth()
      .then(setHealth)
      .catch(() => setError('Backend not reachable yet — start it with: cd backend && uvicorn app.main:app --reload'))
  }, [])

  return (
    <div className="space-y-10">
      <section className="rounded-3xl bg-gradient-to-br from-brand-600 via-brand-500 to-indigo-600 p-8 text-white shadow-xl sm:p-12">
        <p className="mb-2 inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
          Phase 1 — Project Setup ✅
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
          AI-powered customer support,
          <br className="hidden sm:block" /> without the wait.
        </h1>
        <p className="mt-4 max-w-2xl text-brand-50">
          Customers chat with an AI assistant backed by your knowledge base (RAG),
          create tickets instantly, and connect with human agents whenever needed.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/customer" className="rounded-xl bg-white px-5 py-3 font-semibold text-brand-600 shadow hover:bg-brand-50">
            Try Customer Panel →
          </Link>
          <Link to="/agent" className="rounded-xl bg-white/15 px-5 py-3 font-semibold text-white ring-1 ring-white/40 hover:bg-white/25">
            Agent Panel
          </Link>
        </div>
        <div className="mt-6 inline-flex items-center gap-2 rounded-lg bg-black/20 px-3 py-2 text-sm">
          <span className={`h-2 w-2 rounded-full ${health ? 'bg-emerald-400' : 'bg-amber-400'}`} />
          {health ? `Backend: ${health.status} · ${health.service}` : error || 'Checking backend…'}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-bold">Three panels, one platform</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {panels.map((p) => (
            <Link key={p.path} to={p.path} className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
              <div className="text-3xl">{p.icon}</div>
              <h3 className="mt-3 font-bold group-hover:text-brand-600">{p.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{p.desc}</p>
              <span className="mt-3 inline-block text-sm font-semibold text-brand-500">Open →</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-3 text-xl font-bold">Advanced AI features (Phase 6)</h2>
        <div className="flex flex-wrap gap-2">
          {aiFeatures.map((f) => (
            <span key={f} className="rounded-full bg-brand-50 px-3 py-1 text-sm font-medium text-brand-700 ring-1 ring-brand-100">{f}</span>
          ))}
        </div>
        <p className="mt-4 text-sm text-slate-600">
          Stack: React + Tailwind · Python FastAPI + WebSockets · MySQL · LangChain + RAG · Ollama (local, free).
        </p>
      </section>
    </div>
  )
}
