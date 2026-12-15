export default function Customer() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Customer Panel</h1>
      <p className="text-slate-600">Coming in Phase 4 — register/login, AI chat, tickets, history & ratings.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {['Register & Login', 'Chat with AI Assistant', 'Create Support Tickets', 'Check Ticket Status', 'View Previous Conversations', 'Rate Support Experience'].map((f) => (
          <div key={f} className="rounded-xl border border-slate-200 bg-white p-4 font-medium">{f}</div>
        ))}
      </div>
    </div>
  )
}
