import { useCallback, useEffect, useState } from 'react'
import {
  Activity,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Flag,
  RefreshCw,
  Trophy,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, DataState, PageHeading } from '../../components/admin/AdminPrimitives.jsx'
import * as adminApi from '../../services/admin.js'
import { getApiError } from '../../services/api.js'

const cards = [
  { key: 'totalUsers', label: 'Registered users', icon: Users, tone: 'sky' },
  { key: 'totalSports', label: 'Sports', icon: Trophy, tone: 'violet' },
  { key: 'totalTeams', label: 'Teams', icon: Flag, tone: 'amber' },
  { key: 'totalMatches', label: 'Total matches', icon: Activity, tone: 'green' },
  { key: 'upcomingMatches', label: 'Upcoming', icon: CalendarClock, tone: 'sky' },
  { key: 'completedMatches', label: 'Completed', icon: CheckCircle2, tone: 'green' },
  { key: 'totalPredictions', label: 'Predictions', icon: ClipboardList, tone: 'violet' },
]

const tones = {
  sky: 'bg-sky-300/[0.09] text-sky-200',
  violet: 'bg-violet-300/[0.09] text-violet-200',
  amber: 'bg-amber-300/[0.09] text-amber-200',
  green: 'bg-emerald-300/[0.09] text-emerald-200',
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadStats = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setStats(await adminApi.getDashboardStats())
    } catch (requestError) {
      setError(getApiError(requestError, 'Could not load dashboard statistics.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    Promise.resolve().then(() => loadStats())
  }, [loadStats])

  return (
    <>
      <PageHeading
        eyebrow="Admin overview"
        title="Good to see you, admin."
        description="A live snapshot of your sports prediction platform."
        action={
          <Button variant="secondary" onClick={loadStats} disabled={loading}>
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Refresh
          </Button>
        }
      />

      <DataState loading={loading} error={error} onRetry={loadStats}>
        {stats && (
          <>
            <section aria-label="Platform statistics" className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-4">
              {cards.map(({ key, label, icon: Icon, tone }) => (
                <article key={key} className="rounded-2xl border border-white/[0.07] bg-[#0e151d] p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-medium text-slate-500 sm:text-[11px]">{label}</p>
                      <p className="mt-2 text-[26px] font-semibold tracking-tight text-white">
                        {Number(stats[key] ?? 0).toLocaleString()}
                      </p>
                    </div>
                    <span className={`grid size-9 place-items-center rounded-xl ${tones[tone]}`}>
                      <Icon size={17} />
                    </span>
                  </div>
                  <p className="mt-3 text-[9px] text-slate-600">Current database total</p>
                </article>
              ))}
            </section>

            <section className="mt-8">
              <div className="mb-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-slate-500">Quick actions</p>
                <h2 className="mt-1.5 text-lg font-semibold tracking-tight text-white">Manage the matchday</h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <QuickAction to="/admin/matches" icon={Activity} title="Schedule a match" description="Create fixtures and manage schedules." />
                <QuickAction to="/admin/results" icon={CheckCircle2} title="Record a result" description="Declare winners and settle predictions." />
                <QuickAction to="/admin/sports" icon={Trophy} title="Manage sports" description="Update available sports categories." />
                <QuickAction to="/admin/users" icon={Users} title="Users & credits" description="Search accounts and adjust virtual balances." />
              </div>
            </section>

            <p className="mt-8 rounded-xl border border-sky-200/[0.08] bg-sky-200/[0.025] px-4 py-3 text-[10px] leading-5 text-slate-500">
              This workspace operates on virtual credits only. Credit adjustments are ledgered, non-redeemable, and have no cash value.
            </p>
          </>
        )}
      </DataState>
    </>
  )
}

function QuickAction({ to, icon: Icon, title, description }) {
  return (
    <Link
      to={to}
      className="group rounded-2xl border border-white/[0.07] bg-[#0e151d] p-4 transition hover:border-emerald-200/20 hover:bg-[#111a22]"
    >
      <div className="flex items-center justify-between">
        <span className="grid size-9 place-items-center rounded-xl bg-emerald-300/[0.08] text-emerald-200">
          <Icon size={17} />
        </span>
        <ArrowRight size={15} className="text-slate-600 transition group-hover:translate-x-0.5 group-hover:text-emerald-200" />
      </div>
      <h3 className="mt-4 text-xs font-semibold text-slate-200">{title}</h3>
      <p className="mt-1 text-[10px] leading-4 text-slate-500">{description}</p>
    </Link>
  )
}
