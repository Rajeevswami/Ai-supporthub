import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const ROLE_BADGE = {
  admin: 'bg-purple-100 text-purple-700 ring-purple-200',
  agent: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
  customer: 'bg-sky-100 text-sky-700 ring-sky-200',
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const linkCls = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive ? 'bg-brand-500 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`

  const initials = (user?.full_name || '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-lg font-bold text-white">AI</span>
          <span className="text-lg font-bold tracking-tight">
            Support<span className="text-brand-500">Hub</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 sm:flex">
          <NavLink to="/" end className={linkCls}>Home</NavLink>
          <NavLink to="/customer" className={linkCls}>Customer</NavLink>
          <NavLink to="/agent" className={linkCls}>Agent</NavLink>
          <NavLink to="/admin" className={linkCls}>Admin</NavLink>
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold leading-tight text-slate-800">{user?.full_name}</p>
            <p className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1 ${ROLE_BADGE[user?.role] || 'bg-slate-100 text-slate-600 ring-slate-200'}`}>
              {user?.role}
            </p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700" title={user?.email}>
            {initials}
          </div>
          <button
            onClick={handleLogout}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
          >
            Sign out
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      <nav className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 px-3 py-2 sm:hidden">
        <NavLink to="/" end className={linkCls}>Home</NavLink>
        <NavLink to="/customer" className={linkCls}>Customer</NavLink>
        <NavLink to="/agent" className={linkCls}>Agent</NavLink>
        <NavLink to="/admin" className={linkCls}>Admin</NavLink>
      </nav>
    </header>
  )
}
