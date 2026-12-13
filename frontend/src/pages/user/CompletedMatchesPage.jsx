import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CalendarCheck2, RefreshCw } from 'lucide-react'
import UserLayout from '../../components/layout/UserLayout.jsx'
import * as dashboardApi from '../../services/dashboard.js'
import { getApiError } from '../../services/api.js'

const pageSize = 12

function formatScore(score) {
  return Number(score).toLocaleString(undefined, { maximumFractionDigits: 2 })
}

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function getWinner(match) {
  if (match.homeScore == null || match.awayScore == null) return 'Result pending'
  if (match.winningTeamId == null) return 'Draw'
  return String(match.winningTeamId) === String(match.homeTeamId)
    ? match.homeTeamName
    : match.awayTeamName
}

export default function CompletedMatchesPage() {
  const [matches, setMatches] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [reload, setReload] = useState(0)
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
        return dashboardApi.getCompletedMatches(page, pageSize)
      })
      .then((result) => {
        if (!active) return
        setMatches(result.items)
        setPagination(result.pagination)
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError, 'Could not load completed matches.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, reload])

  return (
    <UserLayout>
      <section>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-200">Final scores</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">Completed matches</h1>
            <p className="mt-2 text-xs leading-5 text-slate-500">
              Browse completed fixtures and their recorded results.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReload((value) => value + 1)}
            disabled={loading}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/[0.08] px-3 text-xs text-slate-300 transition hover:bg-white/[0.04] disabled:opacity-50"
          >
            <RefreshCw size={13} /> Refresh
          </button>
        </div>

        {error && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200/10 bg-rose-200/[0.04] px-4 py-3 text-xs text-rose-100" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => setReload((value) => value + 1)} className="font-semibold text-emerald-200">
              Retry
            </button>
          </div>
        )}

        {loading && matches.length === 0 ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="h-52 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0e151d]" />
            ))}
          </div>
        ) : matches.length ? (
          <>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {matches.map((match) => {
                const hasResult = match.homeScore != null && match.awayScore != null
                return (
                  <article key={match.id} className="rounded-2xl border border-white/[0.07] bg-[#0e151d] p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="rounded-full border border-white/[0.07] bg-white/[0.025] px-2.5 py-1 text-[10px] text-slate-400">
                        {match.sportName}
                      </span>
                      <span className="text-right text-[10px] text-slate-500">{formatDate(match.scheduledAt)}</span>
                    </div>
                    <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                      <p className="text-right text-xs font-semibold text-slate-200">{match.homeTeamName}</p>
                      <p className="rounded-lg bg-white/[0.035] px-2.5 py-2 text-sm font-bold tabular-nums text-white">
                        {hasResult ? `${formatScore(match.homeScore)} – ${formatScore(match.awayScore)}` : '—'}
                      </p>
                      <p className="text-xs font-semibold text-slate-200">{match.awayTeamName}</p>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                      <p className="inline-flex min-w-0 items-center gap-1.5 truncate text-[10px] text-emerald-200">
                        <CalendarCheck2 size={13} className="shrink-0" />
                        {getWinner(match)}
                      </p>
                      <Link
                        to={`/matches/${match.id}`}
                        className="shrink-0 text-[10px] font-semibold text-slate-400 transition hover:text-emerald-200"
                      >
                        Match details
                      </Link>
                    </div>
                  </article>
                )
              })}
            </div>
            {pagination?.totalPages > 1 && (
              <div className="mt-5 flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0e151d] px-4 py-3">
                <button
                  type="button"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white disabled:opacity-40"
                >
                  <ArrowLeft size={14} /> Previous
                </button>
                <span className="text-[10px] text-slate-500">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages || loading}
                  onClick={() => setPage((value) => Math.min(pagination.totalPages, value + 1))}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white disabled:opacity-40"
                >
                  Next <ArrowRight size={14} />
                </button>
              </div>
            )}
          </>
        ) : !error ? (
          <div className="rounded-2xl border border-white/[0.07] bg-[#0e151d] px-5 py-12 text-center">
            <CalendarCheck2 size={22} className="mx-auto text-slate-500" />
            <h2 className="mt-3 text-sm font-semibold text-slate-200">No completed matches yet</h2>
            <p className="mt-1 text-xs text-slate-500">Final scores will appear here after results are recorded.</p>
          </div>
        ) : null}
      </section>
    </UserLayout>
  )
}
