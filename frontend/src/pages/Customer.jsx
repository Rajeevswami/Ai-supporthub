import { useCallback, useEffect, useState } from 'react'
import AiAssistant from '../components/customer/AiAssistant.jsx'
import TicketsView from '../components/customer/TicketsView.jsx'
import { EmptyState, Spinner, formatDate } from '../components/ui.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { apiErrorMessage, chatApi, ticketsApi } from '../services/api.js'

const TABS = [
  { id: 'assistant', label: '🤖 AI Assistant' },
  { id: 'tickets', label: '🎫 My Tickets' },
  { id: 'history', label: '🕘 History' },
]

function StatCard({ label, value, hint, tone = 'slate' }) {
  const tones = {
    slate: 'text-slate-900',
    blue: 'text-blue-600',
    amber: 'text-amber-600',
    emerald: 'text-emerald-600',
    purple: 'text-purple-600',
  }
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${tones[tone]}`}>{value}</p>
      {hint && <p className="text-[11px] text-slate-400">{hint}</p>}
    </div>
  )
}

export default function Customer() {
  const { user } = useAuth()
  const [tab, setTab] = useState('assistant')
  const [stats, setStats] = useState(null)
  const [conversations, setConversations] = useState([])
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [openConversationId, setOpenConversationId] = useState(null)
  const [openTicketId, setOpenTicketId] = useState(null)
  const [error, setError] = useState('')

  const loadStats = useCallback(async () => {
    try {
      setStats(await ticketsApi.stats())
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load your summary.'))
    }
  }, [])

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true)
    try {
      setConversations(await chatApi.list())
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load your conversation history.'))
    } finally {
      setLoadingHistory(false)
    }
  }, [])

  useEffect(() => {
    loadStats()
    loadHistory()
  }, [loadStats, loadHistory])

  const handleEscalated = (ticket) => {
    loadStats()
    loadHistory()
    setOpenTicketId(ticket.id)
    setTab('tickets')
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Customer Panel</h1>
          <p className="mt-1 text-slate-600">
            Welcome back, {user?.full_name?.split(' ')[0]} — chat with the AI, raise tickets and
            track them here.
          </p>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Open" value={stats?.open ?? '–'} tone="blue" hint="waiting on support" />
        <StatCard label="In progress" value={stats?.in_progress ?? '–'} tone="amber" hint="agent working" />
        <StatCard label="Resolved" value={stats?.resolved ?? '–'} tone="emerald" hint="closed out" />
        <StatCard
          label="Avg rating"
          value={stats?.average_rating ? stats.average_rating.toFixed(1) : '–'}
          tone="purple"
          hint={stats?.ratings_count ? `${stats.ratings_count} rating(s) given` : 'no ratings yet'}
        />
      </section>

      <nav className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setTab(t.id)
              if (t.id === 'history') loadHistory()
            }}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              tab === t.id ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {tab === 'assistant' && (
        <AiAssistant
          initialConversationId={openConversationId}
          onEscalated={handleEscalated}
          onConversationSaved={loadHistory}
        />
      )}

      {tab === 'tickets' && (
        <TicketsView
          initialTicketId={openTicketId}
          onChanged={() => {
            loadStats()
            loadHistory()
          }}
        />
      )}

      {tab === 'history' && (
        <section className="space-y-3">
          {loadingHistory && (
            <div className="flex justify-center py-12">
              <Spinner />
            </div>
          )}

          {!loadingHistory && conversations.length === 0 && (
            <EmptyState
              icon="🕘"
              title="No conversations yet"
              hint="Your AI chats are saved here so you can pick up where you left off."
              action={
                <button
                  onClick={() => setTab('assistant')}
                  className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  Start a chat
                </button>
              }
            />
          )}

          {!loadingHistory &&
            conversations.map((conversation) => (
              <div
                key={conversation.id}
                className="rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                    {conversation.reference}
                  </span>
                  {conversation.escalated_ticket_id && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                      handed to agent
                    </span>
                  )}
                  <span className="ml-auto text-[11px] text-slate-400">
                    {conversation.message_count} messages · {formatDate(conversation.updated_at)}
                  </span>
                </div>
                <h3 className="mt-2 font-semibold text-slate-900">{conversation.title}</h3>
                {conversation.last_message && (
                  <p className="mt-1 line-clamp-2 text-sm text-slate-500">{conversation.last_message}</p>
                )}
                <button
                  onClick={() => {
                    setOpenConversationId(conversation.id)
                    setTab('assistant')
                  }}
                  className="mt-3 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Open conversation →
                </button>
              </div>
            ))}
        </section>
      )}
    </div>
  )
}
