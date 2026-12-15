import Navbar from '../components/Navbar.jsx'

export default function MainLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <footer className="border-t border-slate-200 bg-white py-4 text-center text-sm text-slate-500">
        AI SupportHub — Phase 1 setup complete · Built with React + FastAPI
      </footer>
    </div>
  )
}
