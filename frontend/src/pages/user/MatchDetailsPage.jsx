import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, MapPin, Trophy } from 'lucide-react'
import UserLayout from '../../components/layout/UserLayout.jsx'
import * as dashboardApi from '../../services/dashboard.js'
import { getApiError } from '../../services/api.js'

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Schedule unavailable'
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(date)
}

function formatScore(value) {
  return Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 })
}

export default function MatchDetailsPage() {
  const { id } = useParams()
  const [match, setMatch] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true)
          setError('')
        }
        return dashboardApi.getMatchDetails(id)
      })
      .then(({ match: result }) => {
        if (active) setMatch(result)
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError, 'Could not load this match.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  const hasResult = match?.homeScore != null && match?.awayScore != null
  const winner =
    !hasResult
      ? 'Result not recorded'
      : match.winningTeamId == null
        ? 'Draw'
        : String(match.winningTeamId) === String(match.homeTeamId)
          ? match.homeTeamName
          : match.awayTeamName

  return (
    <UserLayout>
      <section className="mx-auto max-w-4xl">
        <Link
          to={match?.status === 'completed' ? '/results' : '/dashboard#matches'}
          className="mb-5 inline-flex items-center gap-2 text-xs font-medium text-slate-400 transition hover:text-emerald-200"
        >
          <ArrowLeft size={14} />
          {match?.status === 'completed' ? 'Back to results' : 'Back to upcoming matches'}
        </Link>

        {loading ? (
          <div className="h-80 animate-pulse rounded-3xl border border-white/[0.07] bg-[#0e151d]" />
        ) : error ? (
          <div className="rounded-2xl border border-rose-200/10 bg-[#0e151d] p-5">
            <p className="text-sm text-rose-100" role="alert">{error}</p>
          </div>
        ) : match ? (
          <>
            <div className="overflow-hidden rounded-3xl border border-white/[0.07] bg-[#0e151d]">
              <div className="border-b border-white/[0.06] px-5 py-4 sm:px-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="rounded-full border border-emerald-200/10 bg-emerald-200/[0.04] px-3 py-1.5 text-[10px] font-medium text-emerald-100">
                    {match.sportName}
                  </span>
                  <span className="rounded-full border border-white/[0.08] px-3 py-1.5 text-[10px] capitalize text-slate-400">
                    {match.status}
                  </span>
                </div>
                <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Match details</p>
              </div>

              <div className="grid items-center gap-6 px-5 py-10 sm:grid-cols-[1fr_auto_1fr] sm:px-10">
                <div className="text-center">
                  <p className="text-2xl font-semibold tracking-tight text-white">{match.homeTeamName}</p>
                  <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-600">Home</p>
                </div>
                <div className="text-center">
                  {hasResult ? (
                    <p className="text-3xl font-bold tabular-nums text-white">
                      {formatScore(match.homeScore)} <span className="text-slate-600">–</span> {formatScore(match.awayScore)}
                    </p>
                  ) : (
                    <p className="text-sm font-bold tracking-[0.2em] text-slate-500">VS</p>
                  )}
                  {hasResult && <p className="mt-2 text-[10px] text-emerald-200">{winner}</p>}
                </div>
                <div className="text-center">
                  <p className="text-2xl font-semibold tracking-tight text-white">{match.awayTeamName}</p>
                  <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-600">Away</p>
                </div>
              </div>

              <div className="grid gap-3 border-t border-white/[0.06] px-5 py-5 sm:grid-cols-2 sm:px-7">
                <div className="flex items-start gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] p-3.5">
                  <CalendarDays size={15} className="mt-0.5 shrink-0 text-emerald-200" />
                  <div>
                    <p className="text-[10px] text-slate-500">Scheduled</p>
                    <p className="mt-1 text-xs text-slate-200">{formatDate(match.scheduledAt)}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] p-3.5">
                  <MapPin size={15} className="mt-0.5 shrink-0 text-emerald-200" />
                  <div>
                    <p className="text-[10px] text-slate-500">Venue</p>
                    <p className="mt-1 text-xs text-slate-200">{match.venue || 'Venue not announced'}</p>
                  </div>
                </div>
              </div>

              {match.details && (
                <div className="border-t border-white/[0.06] px-5 py-5 sm:px-7">
                  <h2 className="text-xs font-semibold text-slate-200">Additional information</h2>
                  <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-400">{match.details}</p>
                </div>
              )}
            </div>

            <div className="mt-4 flex items-center gap-2 text-[10px] text-slate-500">
              <Trophy size={13} className="text-emerald-200" />
              Virtual-credit simulation only. Scores and results are provided by the application administrators.
            </div>
          </>
        ) : null}
      </section>
    </UserLayout>
  )
}
