import { useCallback, useEffect, useRef, useState } from 'react'
import { chatApi, apiErrorMessage } from '../../services/api.js'
import { EmptyState, RichText, Spinner, formatDate } from '../ui.jsx'

const SUGGESTIONS = [
  'How long does a refund take?',
  'I was charged twice for one order',
  'The app keeps crashing on Android',
  'How do I reset my password?',
]

export default function AiAssistant({ onEscalated, onConversationSaved, initialConversationId = null }) {
  const [conversations, setConversations] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loadingList, setLoadingList] = useState(true)
  const [loadingThread, setLoadingThread] = useState(false)
  const [sending, setSending] = useState(false)
  const [escalating, setEscalating] = useState(false)
  const [error, setError] = useState('')
  const [handover, setHandover] = useState(null)
  const bottomRef = useRef(null)

  const loadConversations = useCallback(async () => {
    try {
      const list = await chatApi.list()
      setConversations(list)
      return list
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load your chats.'))
      return []
    } finally {
      setLoadingList(false)
    }
  }, [])

  useEffect(() => {
    loadConversations()
  }, [loadConversations])

  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' })
  }, [messages, sending])

  // Opened from the History tab
  useEffect(() => {
    if (initialConversationId) openConversation(initialConversationId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialConversationId])

  const openConversation = async (id) => {
    setActiveId(id)
    setLoadingThread(true)
    setError('')
    setHandover(null)
    try {
      const detail = await chatApi.get(id)
      setMessages(detail.messages)
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not open that conversation.'))
    } finally {
      setLoadingThread(false)
    }
  }

  const newChat = async () => {
    setError('')
    setHandover(null)
    try {
      const reply = await chatApi.start()
      setActiveId(reply.conversation.id)
      setMessages([reply.message])
      loadConversations()
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not start a new chat.'))
    }
  }

  const send = async (text) => {
    const content = (text ?? input).trim()
    if (!content || sending) return

    let conversationId = activeId
    setInput('')
    setError('')

    // Start a conversation implicitly if this is the first message
    if (!conversationId) {
      setSending(true)
      setMessages([{ id: 'tmp-user', sender_role: 'customer', content, created_at: new Date().toISOString() }])
      try {
        const reply = await chatApi.start(content)
        conversationId = reply.conversation.id
        setActiveId(conversationId)
        setMessages((prev) => [
          ...prev,
          { ...reply.message, sources: reply.sources, escalate_suggested: reply.escalate_suggested },
        ])
        loadConversations()
        onConversationSaved?.()
      } catch (err) {
        setError(apiErrorMessage(err, 'The assistant could not reply.'))
      } finally {
        setSending(false)
      }
      return
    }

    setSending(true)
    setMessages((prev) => [
      ...prev,
      { id: `tmp-${Date.now()}`, sender_role: 'customer', content, created_at: new Date().toISOString() },
    ])

    try {
      const reply = await chatApi.send(conversationId, content)
      setMessages((prev) => [
        ...prev,
        { ...reply.message, sources: reply.sources, escalate_suggested: reply.escalate_suggested },
      ])
      loadConversations()
      onConversationSaved?.()
    } catch (err) {
      setError(apiErrorMessage(err, 'The assistant could not reply.'))
    } finally {
      setSending(false)
    }
  }

  const escalate = async () => {
    if (!activeId) return
    setEscalating(true)
    setError('')
    try {
      const result = await chatApi.escalate(activeId)
      setHandover(result.ticket)
      loadConversations()
      onEscalated?.(result.ticket)
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not hand this over to an agent.'))
    } finally {
      setEscalating(false)
    }
  }

  const hasCustomerMessage = messages.some((m) => m.sender_role === 'customer')
  const conversationIsEscalated = conversations.find((c) => c.id === activeId)?.escalated_ticket_id

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
      {/* Past chats */}
      <aside className="rounded-2xl border border-slate-200 bg-white p-3">
        <button
          onClick={newChat}
          className="w-full rounded-xl bg-brand-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-brand-700"
        >
          + New chat
        </button>

        <p className="mt-4 px-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">
          Previous conversations
        </p>

        <div className="mt-2 max-h-[380px] space-y-1 overflow-y-auto">
          {loadingList && <p className="px-1 py-2 text-sm text-slate-400">Loading…</p>}
          {!loadingList && conversations.length === 0 && (
            <p className="px-1 py-2 text-sm text-slate-400">No chats yet.</p>
          )}
          {conversations.map((conversation) => (
            <button
              key={conversation.id}
              onClick={() => openConversation(conversation.id)}
              className={`w-full rounded-lg px-2 py-2 text-left transition ${
                activeId === conversation.id ? 'bg-brand-50 ring-1 ring-brand-200' : 'hover:bg-slate-50'
              }`}
            >
              <span className="block truncate text-sm font-medium text-slate-800">
                {conversation.title}
              </span>
              <span className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                {formatDate(conversation.updated_at)}
                {conversation.escalated_ticket_id && (
                  <span className="rounded bg-amber-100 px-1 font-semibold text-amber-700">→ agent</span>
                )}
              </span>
            </button>
          ))}
        </div>
      </aside>

      {/* Chat window */}
      <section className="flex min-h-[520px] flex-col rounded-2xl border border-slate-200 bg-white">
        <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-sm">🤖</span>
            <div>
              <p className="text-sm font-semibold text-slate-800">SupportHub AI</p>
              <p className="text-[11px] text-slate-400">
                Answers from the knowledge base · falls back to a human
              </p>
            </div>
          </div>
          <button
            onClick={escalate}
            disabled={!hasCustomerMessage || escalating || !!conversationIsEscalated}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            title={
              conversationIsEscalated
                ? 'Already handed to an agent'
                : 'Create a ticket with this transcript'
            }
          >
            {escalating ? 'Handing over…' : conversationIsEscalated ? 'Handed over ✓' : '🎧 Talk to a human'}
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5">
          {loadingThread && (
            <div className="flex justify-center py-10">
              <Spinner />
            </div>
          )}

          {!loadingThread && messages.length === 0 && (
            <EmptyState
              icon="🤖"
              title="Ask the AI assistant anything"
              hint="It answers from the platform knowledge base. If it can't help, hand the chat to a human agent."
            />
          )}

          {messages.map((message) => {
            const isCustomer = message.sender_role === 'customer'
            const isSystem = message.sender_role === 'system'
            if (isSystem) {
              return (
                <p key={message.id} className="text-center text-xs italic text-slate-400">
                  {message.content}
                </p>
              )
            }
            return (
              <div key={message.id} className={`flex ${isCustomer ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                    isCustomer
                      ? 'rounded-br-sm bg-brand-600 text-white'
                      : 'rounded-bl-sm bg-slate-100 text-slate-800'
                  }`}
                >
                  {!isCustomer && (
                    <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                      {message.sender_name || 'SupportHub AI'}
                    </p>
                  )}
                  <RichText text={message.content} />

                  {message.sources?.length > 0 && (
                    <div className="mt-3 border-t border-slate-200 pt-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                        Sources
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {message.sources.map((source) => (
                          <span
                            key={source.id}
                            className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200"
                          >
                            📄 {source.title}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {message.escalate_suggested && (
                    <button
                      onClick={escalate}
                      className="mt-3 rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-200"
                    >
                      🎧 Yes, connect me to a human
                    </button>
                  )}
                </div>
              </div>
            )
          })}

          {sending && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm bg-slate-100 px-4 py-3">
                <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.3s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.15s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400" />
              </div>
            </div>
          )}

          {handover && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              <strong>Handed over to a human agent.</strong> Ticket{' '}
              <span className="font-mono font-bold">{handover.reference}</span> was created with this
              transcript and an AI summary.{' '}
              <button onClick={() => onEscalated?.(handover)} className="font-semibold underline">
                View ticket
              </button>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {messages.length === 0 && !loadingThread && (
          <div className="px-4 pb-2">
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => send(suggestion)}
                  className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault()
            send()
          }}
          className="border-t border-slate-100 p-3"
        >
          <div className="flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  send()
                }
              }}
              rows={1}
              placeholder="Describe your issue…"
              disabled={sending || !!conversationIsEscalated}
              className="max-h-32 flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 disabled:bg-slate-50"
            />
            <button
              type="submit"
              disabled={sending || !input.trim() || !!conversationIsEscalated}
              className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send
            </button>
          </div>
          {conversationIsEscalated && (
            <p className="mt-2 text-xs text-amber-700">
              This chat was escalated — continue the conversation in your ticket.
            </p>
          )}
        </form>
      </section>
    </div>
  )
}
