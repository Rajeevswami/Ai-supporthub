export default function Agent() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Support Agent Panel</h1>
      <p className="text-slate-600">Coming in Phase 4–5 — real-time chat, AI reply suggestions, assignment & escalation.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {['View Incoming Tickets', 'Real-time Chat', 'Reply to Customers', 'Assign & Resolve Tickets', 'AI Reply Suggestions', 'Escalate Difficult Problems'].map((f) => (
          <div key={f} className="rounded-xl border border-slate-200 bg-white p-4 font-medium">{f}</div>
        ))}
      </div>
    </div>
  )
}
