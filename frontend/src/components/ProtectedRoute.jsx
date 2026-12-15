import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

function FullScreenLoader({ label = 'Checking your session…' }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-brand-500" />
        <p className="text-sm font-medium text-slate-500">{label}</p>
      </div>
    </div>
  )
}

/** Blocks any route behind login. Unauthenticated visitors always land on /login. */
export function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <FullScreenLoader />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

/** Blocks a route for users whose role isn't allowed. */
export function RequireRole({ roles, children }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (!roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
        <div className="text-4xl">🔒</div>
        <h2 className="mt-3 text-xl font-bold text-amber-900">Access restricted</h2>
        <p className="mt-2 text-sm text-amber-800">
          This area is for <strong>{roles.join(' / ')}</strong> accounts. You're signed in as{' '}
          <strong>{user.role}</strong>.
        </p>
      </div>
    )
  }
  return children
}

export { FullScreenLoader }
