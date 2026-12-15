import { Link, NavLink } from 'react-router-dom'

export default function Navbar() {
  const linkCls = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive ? 'bg-brand-500 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-lg font-bold text-white">AI</span>
          <span className="text-lg font-bold tracking-tight">
            Support<span className="text-brand-500">Hub</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1">
          <NavLink to="/" className={linkCls}>Home</NavLink>
          <NavLink to="/customer" className={linkCls}>Customer</NavLink>
          <NavLink to="/agent" className={linkCls}>Agent</NavLink>
          <NavLink to="/admin" className={linkCls}>Admin</NavLink>
        </nav>
      </div>
    </header>
  )
}
