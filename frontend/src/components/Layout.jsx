import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Activity, FileText, LayoutDashboard, LineChart, LogOut, Menu, MessageSquare, Settings, User, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'

const NAV = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/records', label: 'Medical records', icon: FileText },
  { to: '/app/trends', label: 'Health trends', icon: LineChart },
  { to: '/app/assistant', label: 'AI assistant', icon: MessageSquare },
  { to: '/app/profile', label: 'Profile', icon: User },
  { to: '/app/settings', label: 'Settings', icon: Settings },
]

export function Logo() {
  return (
    <div className="flex items-center gap-2 font-semibold text-slate-900">
      <span className="rounded-lg bg-gradient-to-br from-brand-600 via-teal2-500 to-violet2-500 p-1.5 text-white"><Activity className="h-4 w-4" /></span>
      MediMind AI
    </div>
  )
}

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const onLogout = () => { logout(); navigate('/') }

  const sidebar = (
    <nav className="flex h-full flex-col gap-1 p-4" aria-label="Main">
      <div className="mb-6 px-2"><Logo /></div>
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}
          className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'}`}>
          <Icon className="h-4 w-4" /> {label}
        </NavLink>
      ))}
      <div className="mt-auto rounded-xl border border-slate-200 p-3 text-xs">
        <p className="truncate font-medium text-slate-800">{user?.fullName}</p>
        <p className="truncate text-slate-500">{user?.email}</p>
        <button onClick={onLogout} className="mt-2 flex items-center gap-1 font-medium text-rose-600 hover:underline"><LogOut className="h-3 w-3" /> Log out</button>
      </div>
    </nav>
  )

  return (
    <div className="min-h-screen lg:flex">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-slate-200 bg-white lg:block">{sidebar}</aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <Logo />
        <button aria-label="Open menu" onClick={() => setOpen(true)} className="rounded-lg p-2 hover:bg-slate-100"><Menu className="h-5 w-5" /></button>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 bg-white shadow-xl">
            <button aria-label="Close menu" onClick={() => setOpen(false)} className="absolute right-3 top-3 rounded-lg p-2 hover:bg-slate-100"><X className="h-4 w-4" /></button>
            {sidebar}
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-6xl"><Outlet /></div>
      </main>
    </div>
  )
}
