import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  Activity,
  ArrowUpRight,
  CircleHelp,
  LayoutDashboard,
  LogOut,
  Menu,
  Trophy,
  UserRound,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/auth-context.js'

function formatCredits(value) {
  return Number(value ?? 0).toLocaleString('en-US', { maximumFractionDigits: 2 })
}

function Navigation({ onNavigate }) {
  const links = [
    { href: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { href: '/dashboard#matches', label: 'Discover matches', icon: Activity },
    { href: '/dashboard#history', label: 'My predictions', icon: ArrowUpRight },
    { href: '/results', label: 'Completed results', icon: Trophy },
    { href: '/profile', label: 'Profile', icon: UserRound },
  ]

  return (
    <nav aria-label="Main navigation" className="space-y-1">
      {links.map(({ href, label, icon: Icon, end }) =>
        href.includes('#') ? (
          <a
            key={href}
            href={href}
            onClick={onNavigate}
            className="group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium text-slate-400 transition hover:bg-white/[0.045] hover:text-white"
          >
            <Icon size={17} strokeWidth={1.8} />
            {label}
          </a>
        ) : (
          <NavLink
            key={href}
            to={href}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
                isActive
                  ? 'border border-emerald-300/10 bg-emerald-300/[0.09] text-emerald-200'
                  : 'text-slate-400 hover:bg-white/[0.045] hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={17} strokeWidth={1.8} />
                {label}
                {isActive && <span className="ml-auto size-1.5 rounded-full bg-emerald-300" />}
              </>
            )}
          </NavLink>
        ),
      )}
    </nav>
  )
}

export default function UserLayout({ children }) {
  const { user, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()
  const pageTitle =
    pathname === '/profile'
      ? 'Profile'
      : pathname === '/results'
        ? 'Completed results'
        : pathname.startsWith('/matches/')
          ? 'Match details'
          : 'Dashboard'

  const closeMenu = () => setMenuOpen(false)

  return (
    <div className="min-h-screen bg-[#080d12] text-slate-100">
      {menuOpen && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-30 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={closeMenu}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[268px] flex-col border-r border-white/[0.07] bg-[#0b1117] px-5 py-6 transition-transform duration-300 lg:translate-x-0 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-1">
          <Link to="/dashboard" className="flex items-center gap-3" onClick={closeMenu}>
            <span className="grid size-10 place-items-center rounded-xl bg-emerald-300 text-[#07100c] shadow-[0_0_26px_rgba(110,231,183,0.2)]">
              <Activity size={21} strokeWidth={2.5} />
            </span>
            <span>
              <span className="block text-[15px] font-bold tracking-tight text-white">MATCHDAY</span>
              <span className="block text-[9px] font-semibold uppercase tracking-[0.24em] text-slate-500">
                prediction club
              </span>
            </span>
          </Link>
          <button
            aria-label="Close navigation"
            className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-white/5 hover:text-white lg:hidden"
            onClick={closeMenu}
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-11 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600">
          Workspace
        </div>
        <div className="mt-3">
          <Navigation onNavigate={closeMenu} />
        </div>

        <div className="mt-auto">
          <div className="relative overflow-hidden rounded-2xl border border-emerald-200/10 bg-gradient-to-br from-emerald-300/[0.12] via-emerald-300/[0.04] to-transparent p-4">
            <div className="pointer-events-none absolute -right-7 -top-8 size-24 rounded-full border border-emerald-100/10" />
            <div className="pointer-events-none absolute -right-3 -top-4 size-16 rounded-full border border-emerald-100/10" />
            <div className="relative flex items-center gap-2 text-xs font-medium text-emerald-100/70">
              <span className="size-1.5 rounded-full bg-emerald-300" />
              Virtual balance
            </div>
            <div className="relative mt-3 flex items-end justify-between">
              <p className="text-2xl font-semibold tracking-tight text-white">
                {formatCredits(user?.virtualCredits)}
              </p>
              <span className="pb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200/60">
                credits
              </span>
            </div>
            <p className="relative mt-2 text-[10px] leading-4 text-slate-500">
              For fun, strategy and bragging rights. Never cash.
            </p>
          </div>

          <div className="my-5 border-t border-white/[0.07]" />
          <div className="flex items-center gap-3 px-1">
            <div className="grid size-9 shrink-0 place-items-center rounded-full border border-white/10 bg-[#151e26] text-xs font-bold text-emerald-200">
              {user?.name?.slice(0, 1)?.toUpperCase() ?? 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-200">{user?.name}</p>
              <p className="truncate text-[10px] text-slate-500">Fan account</p>
            </div>
            <button
              aria-label="Sign out"
              className="grid size-8 place-items-center rounded-lg text-slate-500 transition hover:bg-white/5 hover:text-rose-200"
              onClick={signOut}
              title="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
          <p className="mt-5 flex items-center gap-2 px-1 text-[10px] text-slate-600">
            <CircleHelp size={13} />
            Simulation only · no cash prizes
          </p>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[268px]">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-white/[0.06] bg-[#080d12]/85 px-5 backdrop-blur-xl sm:px-8 lg:px-10">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open navigation"
              className="grid size-9 place-items-center rounded-lg border border-white/10 text-slate-300 lg:hidden"
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={18} />
            </button>
            <div className="hidden text-xs text-slate-500 sm:block">
              Your sports, your call <span className="mx-2 text-slate-700">/</span>{' '}
              <span className="text-slate-300">{pageTitle}</span>
            </div>
            <div className="text-xs font-semibold tracking-wide text-white sm:hidden">MATCHDAY</div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden rounded-full border border-white/[0.08] bg-white/[0.025] px-3 py-1.5 text-[10px] font-medium text-slate-400 sm:inline-flex">
              Virtual credits only
            </span>
            <div className="grid size-9 place-items-center rounded-full border border-white/10 bg-[#151e26] text-xs font-bold text-emerald-200">
              {user?.name?.slice(0, 1)?.toUpperCase() ?? 'U'}
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1500px] px-5 py-7 sm:px-8 sm:py-9 lg:px-10">{children}</main>
      </div>
    </div>
  )
}
