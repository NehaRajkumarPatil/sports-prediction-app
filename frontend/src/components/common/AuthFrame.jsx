import { Activity, ArrowLeft, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

const CURRENT_YEAR = new Date().getFullYear()

export default function AuthFrame({ children, title, description, eyebrow, footer, notice }) {
  return (
    <main className="auth-backdrop relative min-h-screen overflow-hidden bg-[#080d12] text-slate-100">
      <div className="pointer-events-none absolute -left-32 top-20 size-[460px] rounded-full bg-emerald-400/[0.07] blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-48 right-0 size-[520px] rounded-full bg-sky-400/[0.05] blur-[140px]" />
      <div className="relative mx-auto flex min-h-screen max-w-[1440px] flex-col px-5 py-6 sm:px-10 lg:px-14">
        <header className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-emerald-300 text-[#07100c]">
              <Activity size={21} strokeWidth={2.5} />
            </span>
            <span>
              <span className="block text-sm font-bold tracking-wide text-white">MATCHDAY</span>
              <span className="block text-[9px] font-semibold uppercase tracking-[0.24em] text-slate-500">
                prediction club
              </span>
            </span>
          </Link>
          <Link
            to="/"
            className="hidden items-center gap-2 text-xs font-medium text-slate-500 transition hover:text-white sm:flex"
          >
            <ArrowLeft size={14} />
            Back to home
          </Link>
        </header>

        <div className="grid flex-1 items-center gap-12 py-12 lg:grid-cols-[1fr_0.78fr] lg:gap-20">
          <section className="relative hidden max-w-xl lg:block">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-200/10 bg-emerald-300/[0.06] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-200">
              <span className="size-1.5 animate-pulse rounded-full bg-emerald-300" />
              All the anticipation. None of the stakes.
            </div>
            <h1 className="text-5xl font-semibold leading-[1.08] tracking-[-0.045em] text-white xl:text-[64px]">
              Matchday is
              <br />
              <span className="text-emerald-300">better together.</span>
            </h1>
            <p className="mt-6 max-w-md text-[15px] leading-7 text-slate-400">
              Follow the fixtures, trust your read of the game and make every prediction with virtual credits.
            </p>
            <div className="mt-11 grid max-w-md grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                <ShieldCheck className="text-emerald-300" size={18} />
                <p className="mt-3 text-xs font-semibold text-slate-200">Just a simulation</p>
                <p className="mt-1 text-[10px] leading-4 text-slate-500">No deposits, withdrawals or cash rewards.</p>
              </div>
              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                <Activity className="text-sky-300" size={18} />
                <p className="mt-3 text-xs font-semibold text-slate-200">Made for match fans</p>
                <p className="mt-1 text-[10px] leading-4 text-slate-500">Follow real fixtures and track your picks.</p>
              </div>
            </div>
          </section>

          <section className="mx-auto w-full max-w-[440px]">
            <div className="mb-6">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300">{eyebrow}</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
            </div>
            <div className="rounded-[22px] border border-white/[0.09] bg-[#0e151d]/90 p-6 shadow-[0_28px_90px_rgba(0,0,0,0.4)] sm:p-8">
              {notice}
              {children}
              {footer}
            </div>
            <p className="mt-5 text-center text-[10px] leading-5 text-slate-600">
              By continuing, you agree to use Matchday for entertainment only. Virtual credits have no cash value.
            </p>
          </section>
        </div>
        <footer className="flex items-center justify-between border-t border-white/[0.06] py-5 text-[10px] text-slate-600">
          <span>© {CURRENT_YEAR} Matchday</span>
          <span>Play for fun. Keep it friendly.</span>
        </footer>
      </div>
    </main>
  )
}
