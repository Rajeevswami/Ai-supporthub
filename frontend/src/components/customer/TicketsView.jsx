import { useCallback, useEffect, useState } from 'react'
import { apiErrorMessage, ticketsApi } from '../../services/api.js'
import {
  CategoryChip,
  EmptyState,
  PriorityBadge,
  Spinner,
  StatusBadge,
  formatDate,
} from '../ui.jsx'
import TicketDetail from './TicketDetail.jsx'

const FILTERS = [
  { id: '', label: 'All' },
  { id: 'open', label: 'Open' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'resolved', label: 'Resolved' },
]

export default function TicketsView({ initialTicketId, onChanged }) {
  const [tickets, setTickets] = useState([])
  const [filter, setFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedId, setSelectedId] = useState(initialTicketId ?? null)

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ subject: '', description: '' })
  const [creating, setCreating] = useState(false)
  const [created, setCreated] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await ticketsApi.list(filter || undefined)
      setTickets(data)
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load your tickets.'))
    } finally {
      setLoading(false)
    }
  }, [filter])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (initialTicketId) setSelectedId(initialTicketId)
  }, [initialTicketId])

  const submit = async (e) => {
    e.preventDefault()
    setCreating(true)
    setError('')
    try {
      const ticket = await ticketsApi.create({
        subject: form.subject.trim(),
        description: form.description.trim(),
      })
      setCreated(ticket)
      setForm({ subject: '', description: '' })
      setShowForm(false)
      setSelectedId(ticket.id)
      await load()
      onChanged?.()
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not create the ticket.'))
    } finally {
      setCreating(false)
    }
  }

  if (selectedId) {
    return (
      <TicketDetail
        ticketId={selectedId}
        onBack={() => {
          setSelectedId(null)
          load()
        }}
        onChanged={() => {
          load()
          onChanged?.()
        }}
      />
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                filter === f.id ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <button
          onClick={() => {
            setShowForm((s) => !s)
            setCreated(null)
          }}
          className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700"
        >
          {showForm ? 'Cancel' : '+ New ticket'}
        </button>
      </div>

      {created && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <strong>{created.reference} created.</strong> AI triage set it to{' '}
          <strong className="capitalize">{created.category}</strong> ·{' '}
          <strong className="capitalize">{created.priority} priority</strong> · detected sentiment{' '}
          <strong className="capitalize">{created.sentiment}</strong>.
        </div>
      )}

      {showForm && (
        <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="font-semibold text-slate-900">Create a support ticket</h3>
          <p className="mt-0.5 text-sm text-slate-500">
            The AI reads your message and sets the category, priority and sentiment automatically.
          </p>

          <label htmlFor="subject" className="mt-4 block text-sm font-medium text-slate-700">
            Subject
          </label>
          <input
            id="subject"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            required
            minLength={4}
            placeholder="e.g. Refund not received"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
          />

          <label htmlFor="description" className="mt-3 block text-sm font-medium text-slate-700">
            What happened?
          </label>
          <textarea
            id="description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required
            minLength={10}
            rows={4}
            placeholder="Include order IDs, dates, and what you've already tried."
            className="mt-1 w-full resize-none rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
          />

          <button
            type="submit"
            disabled={creating}
            className="mt-4 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
          >
            {creating ? 'Creating…' : 'Submit ticket'}
          </button>
        </form>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading && (
        <div className="flex justify-center rounded-2xl border border-slate-200 bg-white py-14">
          <Spinner />
        </div>
      )}

      {!loading && tickets.length === 0 && (
        <EmptyState
          icon="🎫"
          title="No tickets here"
          hint="Create a ticket and our AI will categorise it, set a priority and route it to the right agent."
          action={
            <button
              onClick={() => setShowForm(true)}
              className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Create your first ticket
            </button>
          }
        />
      )}

      <div className="space-y-2">
        {tickets.map((ticket) => (
          <button
            key={ticket.id}
            onClick={() => setSelectedId(ticket.id)}
            className="block w-full rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-brand-300 hover:shadow-sm"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                {ticket.reference}
              </span>
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} showIcon={false} />
              <CategoryChip category={ticket.category} />
              {ticket.rating ? (
                <span className="ml-auto text-sm text-amber-500" title={`Rated ${ticket.rating}/5`}>
                  {'★'.repeat(ticket.rating)}
                  <span className="text-slate-300">{'★'.repeat(5 - ticket.rating)}</span>
                </span>
              ) : null}
            </div>
            <h3 className="mt-2 font-semibold text-slate-900">{ticket.subject}</h3>
            <p className="mt-1 text-xs text-slate-500">
              {ticket.message_count} message{ticket.message_count === 1 ? '' : 's'} · updated{' '}
              {formatDate(ticket.updated_at)}
              {ticket.assigned_agent_name ? ` · ${ticket.assigned_agent_name}` : ''}
            </p>
          </button>
        ))}
      </div>
    </div>
  )
}
