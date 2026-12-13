import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  CircleDot,
  Clock3,
  LoaderCircle,
  LockKeyhole,
  Medal,
  RefreshCw,
  Sparkles,
  Trophy,
  Wallet,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import UserLayout from '../../components/layout/UserLayout.jsx'
import { useAuth } from '../../context/auth-context.js'
import { getApiError } from '../../services/api.js'
import * as dashboardApi from '../../services/dashboard.js'

const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })
const TODAY_LABEL = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  month: 'short',
  day: 'numeric',
}).format(new Date())

function formatCredits(value) {
  return numberFormat.format(Number(value ?? 0))
}

function formatMatchDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return { day: 'Date TBC', time: 'Time TBC' }
  }
  return {
    day: new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' }).format(date),
    time: new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(date),
  }
}

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function StatCard({ icon: Icon, label, value, caption, tone = 'green' }) {
  const colors =
    tone === 'blue'
      ? 'bg-sky-300/[0.09] text-sky-200'
      : tone === 'amber'
        ? 'bg-amber-300/[0.09] text-amber-200'
        : 'bg-emerald-300/[0.09] text-emerald-200'

  return (
    <article className="rounded-2xl border border-white/[0.07] bg-[#0e151d] p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-[25px] font-semibold tracking-tight text-white">{value}</p>
        </div>
        <span className={`grid size-9 place-items-center rounded-xl ${colors}`}>
          <Icon size={17} />
        </span>
      </div>
      <p className="mt-3 text-[10px] text-slate-600">{caption}</p>
    </article>
  )
}

function TeamBadge({ team, home }) {
  const initials = (team.shortName || team.name || '?').slice(0, 3).toUpperCase()
  return (
    <div
      className={`grid size-11 shrink-0 place-items-center rounded-2xl border text-[10px] font-bold tracking-wide ${
        home
          ? 'border-sky-200/10 bg-sky-300/[0.09] text-sky-200'
          : 'border-violet-200/10 bg-violet-300/[0.09] text-violet-200'
      }`}
      aria-hidden="true"
    >
      {initials}
    </div>
  )
}

function MatchCard({ match, onPick }) {
  const scheduled = formatMatchDate(match.scheduledAt)
  const home = { id: match.homeTeamId, name: match.homeTeamName, shortName: match.homeTeamShortName }
  const away = { id: match.awayTeamId, name: match.awayTeamName, shortName: match.awayTeamShortName }

  return (
    <article className="match-card rounded-2xl border border-white/[0.07] bg-[#0e151d] p-4 transition duration-200 hover:border-emerald-200/20 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.025] px-2.5 py-1 text-[10px] font-medium text-slate-400">
          <CircleDot size={12} className="text-emerald-300" />
          {match.sportName}
        </span>
        <span className="text-[10px] font-medium text-slate-500">{scheduled.day}</span>
      </div>

      <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div className="flex min-w-0 flex-col items-center text-center">
          <TeamBadge team={home} home />
          <span className="mt-2.5 line-clamp-1 text-xs font-semibold text-slate-200">{home.name}</span>
          <span className="mt-1 text-[9px] text-slate-600">HOME</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="text-[9px] font-bold tracking-[0.16em] text-slate-600">VS</span>
          <span className="inline-flex items-center gap-1 text-[9px] text-slate-500">
            <Clock3 size={10} />
            {scheduled.time}
          </span>
        </div>
        <div className="flex min-w-0 flex-col items-center text-center">
          <TeamBadge team={away} />
          <span className="mt-2.5 line-clamp-1 text-xs font-semibold text-slate-200">{away.name}</span>
          <span className="mt-1 text-[9px] text-slate-600">AWAY</span>
        </div>
      </div>

      <div className="mt-5 border-t border-white/[0.06] pt-3">
        <p className="mb-2 text-center text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-600">
          Choose your winner
        </p>
        <div className="grid grid-cols-2 gap-2">
          {[home, away].map((team) => (
            <button
              key={team.id}
              onClick={() => onPick(match, team)}
              className="flex min-w-0 items-center justify-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.025] px-2 py-2.5 text-[10px] font-semibold text-slate-300 transition hover:border-emerald-200/30 hover:bg-emerald-300/[0.07] hover:text-emerald-100"
            >
              <span className="truncate">{team.shortName || team.name}</span>
              <ArrowUpRight size={12} className="shrink-0 text-emerald-300" />
            </button>
          ))}
        </div>
        <Link
          to={`/matches/${match.id}`}
          className="mt-3 block text-center text-[10px] font-medium text-slate-500 transition hover:text-emerald-200"
        >
          View match details
        </Link>
      </div>
    </article>
  )
}

function PredictionRow({ prediction }) {
  const statusStyles = {
    pending: 'border-amber-200/10 bg-amber-200/[0.06] text-amber-200',
    won: 'border-emerald-200/10 bg-emerald-200/[0.06] text-emerald-200',
    lost: 'border-rose-200/10 bg-rose-200/[0.06] text-rose-200',
  }
  const scheduled = formatMatchDate(prediction.scheduledAt)
  const status = prediction.status?.toLowerCase()

  return (
    <article className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-white/[0.055] py-3.5 last:border-0">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-xs font-semibold text-slate-200">
            {prediction.homeTeamName} <span className="font-normal text-slate-600">vs</span> {prediction.awayTeamName}
          </p>
          <span className="text-[9px] text-slate-600">{scheduled.day}</span>
        </div>
        <p className="mt-1.5 truncate text-[10px] text-slate-500">
          Picked <span className="font-medium text-slate-300">{prediction.selectedTeamName}</span>
          <span className="mx-1.5 text-slate-700">·</span>
          {prediction.sportName}
          {prediction.homeScore != null && prediction.awayScore != null && (
            <span className="ml-2 text-slate-400">
              {prediction.homeScore} – {prediction.awayScore}
            </span>
          )}
        </p>
      </div>
      <div className="flex flex-col items-end gap-1.5">
        <span className={`rounded-full border px-2 py-1 text-[9px] font-semibold capitalize ${statusStyles[status] || statusStyles.pending}`}>
          {status}
        </span>
        <span className="text-[10px] text-slate-500">{formatCredits(prediction.creditsUsed)} cr</span>
      </div>
    </article>
  )
}

function EmptyState({ icon: Icon, title, description, children }) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center px-5 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-2xl border border-white/[0.07] bg-white/[0.025] text-slate-500">
        <Icon size={20} />
      </span>
      <p className="mt-4 text-sm font-semibold text-slate-300">{title}</p>
      <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">{description}</p>
      {children}
    </div>
  )
}

function PredictionDialog({ selection, balance, onClose, onSubmit }) {
  const [stake, setStake] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    const amount = Number(stake)
    if (!/^(0|[1-9]\d*)(\.\d{1,2})?$/.test(stake) || !Number.isFinite(amount) || amount <= 0) {
      setError('Enter a positive amount with up to two decimal places.')
      return
    }
    if (amount > Number(balance ?? 0)) {
      setError('Your stake cannot exceed your available virtual credits.')
      return
    }
    setSubmitting(true)
    try {
      await onSubmit({ match: selection.match, team: selection.team, stake })
    } catch (requestError) {
      setError(getApiError(requestError, 'Your prediction could not be submitted.'))
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-5"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose()
      }}
    >
      <section
        aria-labelledby="prediction-dialog-title"
        aria-modal="true"
        className="w-full max-w-[440px] rounded-t-3xl border border-white/10 bg-[#0e151d] p-5 shadow-[0_30px_100px_rgba(0,0,0,0.65)] sm:rounded-3xl sm:p-7"
        role="dialog"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300">Virtual prediction</p>
            <h2 id="prediction-dialog-title" className="mt-2 text-xl font-semibold text-white">Lock in your pick</h2>
          </div>
          <button
            aria-label="Close prediction form"
            className="grid size-9 place-items-center rounded-xl border border-white/[0.07] text-slate-400 hover:text-white"
            onClick={onClose}
            disabled={submitting}
          >
            <X size={17} />
          </button>
        </div>

        <div className="mt-5 rounded-2xl border border-emerald-200/10 bg-emerald-200/[0.04] p-4">
          <p className="text-[10px] text-slate-500">{selection.match.sportName}</p>
          <p className="mt-1 text-sm font-semibold text-white">
            {selection.match.homeTeamName} <span className="font-normal text-slate-600">vs</span>{' '}
            {selection.match.awayTeamName}
          </p>
          <p className="mt-2 text-xs text-emerald-200">
            Your pick: <span className="font-bold">{selection.team.name}</span>
          </p>
        </div>

        <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
          <label className="block">
            <span className="mb-2 flex items-center justify-between text-xs font-medium text-slate-300">
              Stake in virtual credits
              <span className="text-[10px] font-normal text-slate-500">
                Available: {formatCredits(balance)}
              </span>
            </span>
            <span className="relative block">
              <Wallet size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600" />
              <input
                autoFocus
                className="h-12 w-full rounded-xl border border-white/[0.09] bg-[#080d12] pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-300/50 focus:ring-4 focus:ring-emerald-300/[0.07]"
                inputMode="decimal"
                min="0.01"
                max={balance}
                step="0.01"
                type="number"
                placeholder="Enter your stake"
                value={stake}
                onChange={(event) => setStake(event.target.value)}
                required
              />
            </span>
          </label>
          <p className="flex items-start gap-2 text-[10px] leading-4 text-slate-500">
            <LockKeyhole size={13} className="mt-0.5 shrink-0 text-slate-600" />
            Credits are for simulation only and have no cash or redemption value.
          </p>
          {error && (
            <p className="rounded-xl border border-rose-300/15 bg-rose-300/[0.07] px-3.5 py-3 text-xs leading-5 text-rose-200" role="alert">
              {error}
            </p>
          )}
          <button
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-300 px-4 text-sm font-bold text-[#07100c] transition hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={submitting || Number(balance ?? 0) <= 0}
          >
            {submitting && <LoaderCircle size={16} className="animate-spin" />}
            {submitting ? 'Submitting pick…' : 'Confirm prediction'}
          </button>
        </form>
      </section>
    </div>
  )
}

export default function DashboardPage() {
  const { user, refreshProfile } = useAuth()
  const [sports, setSports] = useState([])
  const [matches, setMatches] = useState([])
  const [pagination, setPagination] = useState(null)
  const [predictions, setPredictions] = useState([])
  const [predictionCount, setPredictionCount] = useState(0)
  const [selectedSport, setSelectedSport] = useState('')
  const [selection, setSelection] = useState(null)
  const [loading, setLoading] = useState(true)
  const [dashboardError, setDashboardError] = useState('')
  const [toast, setToast] = useState('')

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setDashboardError('')
    const [sportsResult, matchesResult, historyResult] = await Promise.allSettled([
      dashboardApi.getSports(),
      dashboardApi.getUpcomingMatches(selectedSport || undefined),
      dashboardApi.getPredictionHistory(),
    ])

    const failures = []
    if (sportsResult.status === 'fulfilled') {
      setSports(sportsResult.value.items)
    } else {
      failures.push(`Sports: ${getApiError(sportsResult.reason)}`)
    }
    if (matchesResult.status === 'fulfilled') {
      setMatches(matchesResult.value.items)
      setPagination(matchesResult.value.pagination)
    } else {
      failures.push(`Matches: ${getApiError(matchesResult.reason)}`)
    }
    if (historyResult.status === 'fulfilled') {
      setPredictions(historyResult.value.items)
      setPredictionCount(historyResult.value.pagination.total)
    } else {
      failures.push(`Prediction history: ${getApiError(historyResult.reason)}`)
    }

    setDashboardError(failures.join(' '))
    setLoading(false)
  }, [selectedSport])

  useEffect(() => {
    let active = true
    Promise.resolve().then(() => {
      if (active) loadDashboard()
    })
    return () => {
      active = false
    }
  }, [loadDashboard])

  const settledPredictions = useMemo(
    () => predictions.filter((prediction) => ['won', 'lost'].includes(prediction.status)),
    [predictions],
  )
  const wins = settledPredictions.filter((prediction) => prediction.status === 'won').length
  const recentAccuracy = settledPredictions.length
    ? `${Math.round((wins / settledPredictions.length) * 100)}%`
    : '—'
  const pendingPredictions = predictions.filter((prediction) => prediction.status === 'pending').length

  function chooseSport(sportId) {
    setSelectedSport(sportId)
  }

  async function submitPrediction({ match, team, stake }) {
    await dashboardApi.createPrediction({
      match_id: match.id,
      selected_team_id: team.id,
      credits_used: stake,
    })
    setSelection(null)
    setToast(`Pick saved: ${team.name} to win.`)
    window.setTimeout(() => setToast(''), 4500)
    void loadDashboard()
    refreshProfile().catch((error) => {
      setDashboardError(`Prediction saved, but balance refresh failed: ${getApiError(error)}`)
    })
  }

  return (
    <UserLayout>
      <div className="dashboard-backdrop">
        <section className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">{getGreeting()}, {user?.name?.split(' ')[0]}</p>
            <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-white sm:text-[30px]">
              Your matchday, <span className="text-emerald-300">your call.</span>
            </h1>
            <p className="mt-2 text-xs text-slate-500">A little instinct goes a long way. What are you backing today?</p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-[10px] text-slate-400">
            <CalendarDays size={14} className="text-emerald-300" />
            {TODAY_LABEL}
          </div>
        </section>

        {dashboardError && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-300/15 bg-rose-300/[0.06] px-4 py-3 text-xs text-rose-100" role="alert">
            <span>{dashboardError}</span>
            <button onClick={loadDashboard} className="inline-flex items-center gap-1.5 font-semibold hover:text-white">
              <RefreshCw size={13} />
              Retry
            </button>
          </div>
        )}
        {toast && (
          <div className="fixed right-5 top-20 z-40 flex max-w-sm items-center gap-2 rounded-xl border border-emerald-200/15 bg-[#102019] px-4 py-3 text-xs font-medium text-emerald-100 shadow-xl" role="status">
            <Check size={15} className="shrink-0 text-emerald-300" />
            {toast}
          </div>
        )}

        <section className="dashboard-hero relative mb-6 overflow-hidden rounded-[24px] border border-emerald-200/[0.1] p-5 sm:p-7 lg:p-8">
          <div className="pointer-events-none absolute -right-10 -top-24 size-80 rounded-full border border-emerald-100/[0.08]" />
          <div className="pointer-events-none absolute -right-2 -top-16 size-64 rounded-full border border-emerald-100/[0.07]" />
          <div className="pointer-events-none absolute right-8 top-[-44px] size-48 rounded-full border border-emerald-100/[0.07]" />
          <div className="relative grid items-center gap-6 md:grid-cols-[1fr_auto]">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-100/10 bg-black/15 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.17em] text-emerald-100/80">
                <Sparkles size={12} />
                The season is yours to call
              </span>
              <h2 className="mt-4 text-[26px] font-semibold leading-tight tracking-tight text-white sm:text-[34px]">
                Read the game.
                <br className="hidden sm:block" /> Make your moment.
              </h2>
              <p className="mt-2 max-w-md text-xs leading-5 text-slate-400">
                Explore the upcoming fixtures and back your football instincts with virtual credits.
              </p>
              <a
                href="#matches"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-300 px-4 py-2.5 text-xs font-bold text-[#07100c] transition hover:bg-emerald-200"
              >
                Explore fixtures
                <ArrowRight size={14} />
              </a>
            </div>
            <div className="hidden min-w-[184px] rounded-2xl border border-white/10 bg-[#07100c]/30 p-4 backdrop-blur-sm md:block">
              <p className="text-[9px] font-bold uppercase tracking-[0.17em] text-emerald-100/60">Next up</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-white">
                {loading ? '—' : pagination?.total ?? 0}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">scheduled fixtures</p>
              <div className="mt-4 flex -space-x-2">
                {sports.slice(0, 4).map((sport, index) => (
                  <span
                    key={sport.id}
                    className={`grid size-7 place-items-center rounded-full border-2 border-[#10231b] text-[8px] font-bold ${
                      index % 2 ? 'bg-sky-300/20 text-sky-100' : 'bg-emerald-300/20 text-emerald-100'
                    }`}
                    title={sport.name}
                  >
                    {sport.name.slice(0, 1).toUpperCase()}
                  </span>
                ))}
                <span className="grid size-7 place-items-center rounded-full border-2 border-[#10231b] bg-white/10 text-slate-400">
                  <Trophy size={11} />
                </span>
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Your statistics" className="mb-8 grid grid-cols-2 gap-3 xl:grid-cols-4">
          <StatCard icon={Wallet} label="Available credits" value={formatCredits(user?.virtualCredits)} caption="Virtual balance · not redeemable" />
          <StatCard icon={CalendarDays} label="Upcoming fixtures" value={loading ? '—' : String(pagination?.total ?? 0)} caption="Matches open for predictions" tone="blue" />
          <StatCard icon={Medal} label="Your predictions" value={String(predictionCount)} caption={`${pendingPredictions} pending in your latest 20`} tone="amber" />
          <StatCard icon={ArrowUpRight} label="Recent accuracy" value={recentAccuracy} caption={`Based on ${settledPredictions.length} settled recent picks`} />
        </section>

        <section id="matches" className="scroll-mt-24">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-emerald-300 shadow-[0_0_10px_rgba(110,231,183,0.7)]" />
                <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-emerald-200">Live schedule</p>
              </div>
              <h2 className="mt-2 text-lg font-semibold tracking-tight text-white">Upcoming matches</h2>
            </div>
            <p className="text-[10px] text-slate-600">Choose a side to make a virtual prediction</p>
          </div>

          <div className="mb-4 flex gap-2 overflow-x-auto pb-2">
            <button
              onClick={() => chooseSport('')}
              className={`shrink-0 rounded-full border px-3.5 py-2 text-[10px] font-semibold transition ${
                selectedSport === ''
                  ? 'border-emerald-200/20 bg-emerald-300/[0.1] text-emerald-100'
                  : 'border-white/[0.07] bg-white/[0.02] text-slate-500 hover:text-slate-200'
              }`}
            >
              All sports
            </button>
            {sports.map((sport) => (
              <button
                key={sport.id}
                onClick={() => chooseSport(String(sport.id))}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[10px] font-semibold transition ${
                  selectedSport === String(sport.id)
                    ? 'border-emerald-200/20 bg-emerald-300/[0.1] text-emerald-100'
                    : 'border-white/[0.07] bg-white/[0.02] text-slate-500 hover:text-slate-200'
                }`}
              >
                <CircleDot size={12} />
                {sport.name}
              </button>
            ))}
          </div>

          {loading && matches.length === 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="h-[245px] animate-pulse rounded-2xl border border-white/[0.05] bg-white/[0.025]" />
              ))}
            </div>
          ) : matches.length ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {matches.map((match) => (
                <MatchCard key={match.id} match={match} onPick={(pickedMatch, team) => setSelection({ match: pickedMatch, team })} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-white/[0.07] bg-[#0e151d]">
              <EmptyState
                icon={CalendarDays}
                title="No upcoming fixtures"
                description={selectedSport ? 'There are no scheduled matches in this category right now.' : 'There are no scheduled matches available right now. Check back soon.'}
              />
            </div>
          )}
        </section>

        <section id="history" className="mt-8 scroll-mt-24">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-slate-500">Your activity</p>
              <h2 className="mt-2 text-lg font-semibold tracking-tight text-white">Recent predictions</h2>
            </div>
            <span className="rounded-full border border-white/[0.07] px-2.5 py-1 text-[9px] font-medium text-slate-500">
              {predictionCount} total
            </span>
          </div>
          <div className="grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
            <div className="rounded-2xl border border-white/[0.07] bg-[#0e151d] px-4 sm:px-5">
              {predictions.length ? (
                predictions.slice(0, 6).map((prediction) => (
                  <PredictionRow key={prediction.id} prediction={prediction} />
                ))
              ) : (
                <EmptyState
                  icon={Trophy}
                  title="Your picks start here"
                  description="Make a prediction on an upcoming match and it will appear here."
                >
                  <a href="#matches" className="mt-4 text-xs font-semibold text-emerald-300 hover:text-emerald-200">
                    Browse matches →
                  </a>
                </EmptyState>
              )}
            </div>

            <aside className="relative overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0e151d] p-5">
              <div className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full bg-sky-300/[0.05] blur-2xl" />
              <div className="relative flex items-center justify-between">
                <span className="grid size-9 place-items-center rounded-xl bg-sky-300/[0.09] text-sky-200">
                  <Trophy size={17} />
                </span>
                <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-600">Matchday note</span>
              </div>
              <h3 className="relative mt-5 text-sm font-semibold text-white">Good calls take good timing.</h3>
              <p className="relative mt-2 text-xs leading-5 text-slate-500">
                Predictions close when a fixture starts. Your virtual stake is deducted on submission, so check your pick before you lock it in.
              </p>
              <div className="relative mt-5 flex items-center gap-2 border-t border-white/[0.06] pt-4 text-[10px] text-slate-500">
                <Clock3 size={13} className="text-sky-200/70" />
                Upcoming matches only
              </div>
            </aside>
          </div>
        </section>

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-5 text-[9px] text-slate-600">
          <span>Matchday is a virtual-credit sports simulation.</span>
          <span className="inline-flex items-center gap-1.5"><LockKeyhole size={11} /> Credits have no cash value.</span>
        </footer>
      </div>

      {selection && (
        <PredictionDialog
          selection={selection}
          balance={user?.virtualCredits}
          onClose={() => setSelection(null)}
          onSubmit={submitPrediction}
        />
      )}
    </UserLayout>
  )
}
