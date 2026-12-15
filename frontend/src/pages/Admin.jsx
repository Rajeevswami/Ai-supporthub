export default function Admin() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Admin Panel</h1>
      <p className="text-slate-600">Coming in Phase 4 — user management, knowledge base, analytics & AI monitoring.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {['Manage Customers & Agents', 'Monitor Conversations', 'Manage Knowledge Base', 'Ticket Analytics', 'Monitor AI Performance', 'Roles & Permissions'].map((f) => (
          <div key={f} className="rounded-xl border border-slate-200 bg-white p-4 font-medium">{f}</div>
        ))}
      </div>
    </div>
  )
}
