import { useEffect, useState } from 'react'
import { apiErrorMessage, ticketsApi } from '../../services/api.js'
import {
  CategoryChip,
  PriorityBadge,
  RichText,
  SentimentChip,
  Spinner,
  Stars,
  StatusBadge,
  formatDate,
} from '../ui.jsx'

export default function TicketDetail({ ticketId, onBack, onChanged }) {
  const [ticket, setTicket] = useState(null)
  const [loading, setLoading] = useState(true)
  const [reply, setReply] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [savingRating, setSavingRating] = useState(false)
  const [ratingSaved, setRatingSaved] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      try {
        const data = await ticketsApi.get(ticketId)
        if (cancelled) return
        setTicket(data)
        setRating(data.rating || 0)
      } catch (err) {
        if (!cancelled) setError(apiErrorMessage(err, 'Could not open this ticket.'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [ticketId])

  const sendReply = async (e) => {
    e.preventDefault()
    if (!reply.trim() || sending) return
    setSending(true)
    setError('')
    try {
      await ticketsApi.addMessage(ticketId, reply.trim())
      setReply('')
      const fresh = await ticketsApi.get(ticketId)
      setTicket(fresh)
      onChanged?.()
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not send your reply.'))
    } finally {
      setSending(false)
    }
  }

  const submitRating = async () => {
    if (!rating) {
      setError('Pick a star rating first.')
      return
    }
    setSavingRating(true)
    setError('')
    try {
      await ticketsApi.rate(ticketId, rating, comment.trim() || null)
      setRatingSaved(true)
      const fresh = await ticketsApi.get(ticketId)
      setTicket(fresh)
      onChanged?.()
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save your rating.'))
    } finally {
      setSavingRating(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center rounded-2xl border border-slate-200 bg-white py-16">
        <Spinner />
      </div>
    )
  }

  if (!ticket) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error || 'Ticket not found.'}
        <button onClick={onBack} className="ml-2 font-semibold underline">Go back</button>
      </div>
    )
  }

  const isResolved = ticket.status === 'resolved' || ticket.status === 'closed'
  const isClosed = ticket.status === 'closed'

  return (
    <div className="space-y-4">
      <button
        onClick={onBack}
        className="text-sm font-semibold text-brand-600 hover:text-brand-700"
      >
        ← Back to tickets
      </button>

      <div className="rounded-2xl border border-slate-200 bg-white">
        <header className="border-b border-slate-100 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white">
              {ticket.reference}
            </span>
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            <CategoryChip category={ticket.category} />
            <SentimentChip sentiment={ticket.sentiment} />
          </div>
          <h2 className="mt-3 text-xl font-bold text-slate-900">{ticket.subject}</h2>
          <p className="mt-1 text-xs text-slate-500">
            Created {formatDate(ticket.created_at)}
            {ticket.assigned_agent_name ? ` · Assigned to ${ticket.assigned_agent_name}` : ' · Awaiting assignment'}
            {ticket.resolved_at ? ` · Resolved ${formatDate(ticket.resolved_at)}` : ''}
          </p>
        </header>

        <div className="space-y-4 p-5">
          {ticket.messages.map((message) => {
            if (message.sender_role === 'system') {
              return (
                <p key={message.id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs italic text-slate-500">
                  {message.content}
                </p>
              )
            }
            const mine = message.sender_role === 'customer'
            return (
              <div key={message.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                    mine
                      ? 'rounded-br-sm bg-brand-600 text-white'
                      : 'rounded-bl-sm bg-slate-100 text-slate-800'
                  }`}
                >
                  <p className={`mb-1 text-[11px] font-bold uppercase tracking-wide ${mine ? 'text-brand-100' : 'text-slate-500'}`}>
                    {message.sender_name} · {message.sender_role === 'agent' ? 'Support' : 'You'}
                  </p>
                  <RichText text={message.content} />
                  <p className={`mt-1 text-[10px] ${mine ? 'text-brand-200' : 'text-slate-400'}`}>
                    {formatDate(message.created_at)}
                  </p>
                </div>
              </div>
            )
          })}
        </div>

        {!isClosed && (
          <form onSubmit={sendReply} className="border-t border-slate-100 p-4">
            <div className="flex items-end gap-2">
              <textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                rows={2}
                placeholder="Add more details or reply…"
                className="flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
              />
              <button
                type="submit"
                disabled={sending || !reply.trim()}
                className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
              >
                {sending ? 'Sending…' : 'Reply'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Rating */}
      {isResolved && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="font-semibold text-slate-900">Rate this support experience</h3>
          {ratingSaved && (
            <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              Thanks! Your feedback was saved.
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <Stars value={rating} onChange={setRating} />
            <span className="text-sm text-slate-500">
              {rating ? `${rating} of 5` : 'Tap a star to rate'}
            </span>
          </div>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={2}
            placeholder="Anything you'd like to add? (optional)"
            className="mt-3 w-full resize-none rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
          />
          <button
            onClick={submitRating}
            disabled={savingRating}
            className="mt-3 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            {savingRating ? 'Saving…' : ticket.rating ? 'Update rating' : 'Submit rating'}
          </button>
        </div>
      )}

      {!isResolved && (
        <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">
          You can rate this ticket once support marks it as resolved.
        </p>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
    </div>
  )
}
