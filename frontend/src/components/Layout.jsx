
import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Activity,
  FileText,
  LayoutDashboard,
  LineChart,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  User,
  X,
  ChevronRight,
  HeartPulse,
} from 'lucide-react'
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
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 via-teal2-500 to-violet2-500 text-white shadow-lg shadow-brand-600/20">
        <Activity className="h-5 w-5" />
      </span>
      <div>
        <p className="text-base font-bold tracking-tight text-slate-900">
          MediMind <span className="text-brand-600">AI</span>
        </p>
        <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-slate-400">
          Health intelligence
        </p>
      </div>
    </div>
  )
}

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const onLogout = () => {
    logout()
    navigate('/')
  }

  const initials = (user?.fullName || 'User')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  const sidebar = (
    <nav className="flex h-full flex-col px-4 py-5" aria-label="Main">
      <div className="mb-9 px-2">
        <Logo />
      </div>

      <div className="mb-3 px-3">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
          Workspace
        </p>
      </div>

      <div className="space-y-1">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `group relative flex items-center gap-3 overflow-hidden rounded-xl px-3 py-3 text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-r from-brand-50 to-blue-50 text-brand-700 shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute bottom-2 left-0 top-2 w-1 rounded-r-full bg-brand-600" />
                )}
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                    isActive
                      ? 'bg-white text-brand-600 shadow-sm'
                      : 'bg-slate-100/80 text-slate-500 group-hover:bg-white group-hover:text-brand-600'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="flex-1">{label}</span>
                <ChevronRight
                  className={`h-4 w-4 transition-all ${
                    isActive
                      ? 'translate-x-0 text-brand-500 opacity-100'
                      : '-translate-x-1 text-slate-300 opacity-0 group-hover:translate-x-0 group-hover:opacity-100'
                  }`}
                />
              </>
            )}
          </NavLink>
        ))}
      </div>

      <div className="mt-auto space-y-4">
        <div className="rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 via-white to-teal-50 p-3">
          <div className="mb-2 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm">
              <HeartPulse className="h-4 w-4" />
            </span>
            <p className="text-xs font-semibold text-slate-800">
              Your health matters
            </p>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-500">
            Keep your health records organized in one secure place.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet2-500 text-sm font-bold text-white">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800">
                {user?.fullName || 'User'}
              </p>
              <p className="truncate text-xs text-slate-500">
                {user?.email}
              </p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="mt-3 flex w-full items-center gap-2 rounded-xl border border-rose-100 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </button>
        </div>
      </div>
    </nav>
  )

  return (
    <div className="min-h-screen bg-slate-50/70 lg:flex">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-slate-200/80 bg-white lg:block">
        {sidebar}
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <Logo />
        <button
          aria-label="Open menu"
          onClick={() => setOpen(true)}
          className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-950/40 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-72 bg-white shadow-2xl">
            <button
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              className="absolute right-3 top-3 z-10 rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebar}
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
