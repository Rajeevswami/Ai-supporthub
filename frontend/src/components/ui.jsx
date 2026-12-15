import { Fragment } from 'react'

const STATUS_STYLES = {
  open: 'bg-blue-50 text-blue-700 ring-blue-200',
  in_progress: 'bg-amber-50 text-amber-700 ring-amber-200',
  resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  closed: 'bg-slate-100 text-slate-600 ring-slate-200',
}

const PRIORITY_STYLES = {
  high: 'bg-red-50 text-red-700 ring-red-200',
  medium: 'bg-orange-50 text-orange-700 ring-orange-200',
  low: 'bg-slate-100 text-slate-600 ring-slate-200',
}

const SENTIMENT_ICON = { positive: '😊', neutral: '😐', negative: '😠' }
const CATEGORY_ICON = {
  billing: '💳',
  account: '👤',
  orders: '📦',
  technical: '🛠️',
  general: '💬',
}

export function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${STATUS_STYLES[status] || STATUS_STYLES.closed}`}>
      {status.replace('_', ' ')}
    </span>
  )
}

export function PriorityBadge({ priority, showIcon = true }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${PRIORITY_STYLES[priority] || PRIORITY_STYLES.low}`}>
      {showIcon && priority === 'high' && '●'}
      {priority} priority
    </span>
  )
}

export function CategoryChip({ category }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
      <span aria-hidden>{CATEGORY_ICON[category] || '💬'}</span>
      {category}
    </span>
  )
}

export function SentimentChip({ sentiment }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-600 ring-1 ring-slate-200">
      <span aria-hidden>{SENTIMENT_ICON[sentiment] || '😐'}</span>
      {sentiment}
    </span>
  )
}

/** Renders the **bold** and line breaks in AI answers, without innerHTML. */
export function RichText({ text, className = '' }) {
  const lines = String(text || '').split('\n')

  return (
    <div className={className}>
      {lines.map((line, lineIndex) => {
        const parts = line.split(/(\*\*[^*]+\*\*)/g).filter(Boolean)
        return (
          <p key={lineIndex} className={line.trim() === '' ? 'h-2' : 'leading-relaxed'}>
            {parts.map((part, i) =>
              part.startsWith('**') && part.endsWith('**') ? (
                <strong key={i} className="font-semibold">
                  {part.slice(2, -2)}
                </strong>
              ) : (
                <Fragment key={i}>{part}</Fragment>
              ),
            )}
          </p>
        )
      })}
    </div>
  )
}

export function Stars({ value = 0, onChange, size = 'text-2xl', readOnly = false }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readOnly}
          onClick={() => !readOnly && onChange?.(star)}
          aria-label={`${star} star${star > 1 ? 's' : ''}`}
          className={`${size} leading-none transition ${
            readOnly ? 'cursor-default' : 'hover:scale-110'
          } ${star <= value ? 'text-amber-400' : 'text-slate-300'}`}
        >
          ★
        </button>
      ))}
    </div>
  )
}

export function Spinner({ className = 'h-5 w-5' }) {
  return (
    <span
      className={`inline-block animate-spin rounded-full border-2 border-slate-300 border-t-brand-500 ${className}`}
    />
  )
}

export function EmptyState({ icon = '📭', title, hint, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <div className="text-4xl">{icon}</div>
      <h3 className="mt-3 font-semibold text-slate-800">{title}</h3>
      {hint && <p className="mt-1 max-w-sm text-sm text-slate-500">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value.endsWith('Z') || value.includes('+') ? value : `${value}Z`)
  return date.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}
