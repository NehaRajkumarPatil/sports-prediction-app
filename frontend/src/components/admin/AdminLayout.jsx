import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  ChevronLeft,
  CircleDollarSign,
  ClipboardList,
  Flag,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/auth-context.js'

const navigation = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users & credits', icon: Users },
  { to: '/admin/sports', label: 'Sports', icon: Trophy },
  { to: '/admin/teams', label: 'Teams', icon: Flag },
  { to: '/admin/matches', label: 'Matches', icon: Activity },
  { to: '/admin/results', label: 'Results', icon: CircleDollarSign },
  { to: '/admin/predictions', label: 'Predictions', icon: ClipboardList },
]

export default function AdminLayout() {
  const { user, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const activeSection = navigation.find(({ to, end }) =>
    end ? location.pathname === to : location.pathname.startsWith(to),
  )

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <div className="min-h-screen bg-[#080d12] text-slate-100">
      {menuOpen && (
        <button
          aria-label="Close admin navigation"
          className="fixed inset-0 z-30 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={closeMenu}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-white/[0.07] bg-[#0b1117] px-4 py-5 transition-transform duration-300 lg:translate-x-0 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-2">
          <a href="/admin" className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-emerald-300 text-[#07100c]">
              <Activity size={21} strokeWidth={2.5} />
            </span>
            <span>
              <span className="block text-sm font-bold tracking-wide text-white">MATCHDAY</span>
              <span className="block text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                admin console
              </span>
            </span>
          </a>
          <button
            aria-label="Close admin navigation"
            className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-white/5 hover:text-white lg:hidden"
            onClick={closeMenu}
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-10 px-3 text-[10px] font-bold uppercase tracking-[0.19em] text-slate-600">
          Administration
        </div>
        <nav aria-label="Admin navigation" className="mt-3 space-y-1">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={closeMenu}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                  isActive
                    ? 'border border-emerald-300/10 bg-emerald-300/[0.09] text-emerald-200'
                    : 'text-slate-400 hover:bg-white/[0.045] hover:text-white'
                }`
              }
            >
              <Icon size={16} strokeWidth={1.8} />
              {label}
              {activeSection?.to === to && (
                <span className="ml-auto size-1.5 rounded-full bg-emerald-300" />
              )}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto">
          <div className="rounded-2xl border border-sky-200/[0.09] bg-sky-200/[0.035] p-4">
            <div className="flex items-center gap-2 text-[10px] font-semibold text-sky-100/80">
              <Shield size={14} />
              Protected workspace
            </div>
            <p className="mt-2 text-[10px] leading-4 text-slate-500">
              Admin actions are authenticated and credit changes are recorded in the ledger.
            </p>
          </div>
          <div className="my-4 border-t border-white/[0.07]" />
          <div className="flex items-center gap-2.5 px-1">
            <div className="grid size-9 shrink-0 place-items-center rounded-full border border-white/10 bg-[#151e26] text-xs font-bold text-emerald-200">
              {user?.name?.slice(0, 1)?.toUpperCase() ?? 'A'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-200">{user?.name}</p>
              <p className="truncate text-[10px] text-slate-500">Administrator</p>
            </div>
            <button
              aria-label="Sign out"
              onClick={signOut}
              className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-white/5 hover:text-rose-200"
              title="Sign out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[260px]">
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-white/[0.06] bg-[#080d12]/85 px-5 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open admin navigation"
              onClick={() => setMenuOpen(true)}
              className="grid size-9 place-items-center rounded-lg border border-white/10 text-slate-300 lg:hidden"
            >
              <Menu size={18} />
            </button>
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <BarChart3 size={14} />
              Admin
              <ChevronLeft className="rotate-180 text-slate-700" size={13} />
              <span className="font-medium text-slate-200">{activeSection?.label ?? 'Overview'}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.025] px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-emerald-200/80">
            <span className="size-1.5 rounded-full bg-emerald-300" />
            Virtual simulation
          </div>
        </header>
        <main className="mx-auto max-w-[1500px] px-5 py-7 sm:px-8 sm:py-9">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
