import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, RefreshCw, Trophy } from 'lucide-react'
import {
  AdminModal,
  Button,
  DataState,
  Field,
  InlineError,
  PageHeading,
  StatusBadge,
  TableHead,
  TableShell,
} from '../../components/admin/AdminPrimitives.jsx'
import * as adminApi from '../../services/admin.js'
import { getApiError } from '../../services/api.js'

export default function AdminResultsPage() {
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedMatch, setSelectedMatch] = useState(null)
  const [includeSettled, setIncludeSettled] = useState(false)

  const loadMatches = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await adminApi.listMatches({ page: 1, limit: 100 })
      setMatches(result.items)
    } catch (requestError) {
      setError(getApiError(requestError, 'Could not load match results.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    Promise.resolve().then(() => loadMatches())
  }, [loadMatches])

  const resultMatches = useMemo(() => {
    return matches.filter((match) => {
      const eligible = ['live', 'completed'].includes(match.status)
      if (!eligible || ['cancelled', 'postponed'].includes(match.status)) return false
      const settled = match.homeScore != null && match.awayScore != null
      return includeSettled ? settled : !settled
    })
  }, [includeSettled, matches])

  return (
    <>
      <PageHeading
        eyebrow="Settlement"
        title="Match results"
        description="Record final scores for started matches. A valid winning result settles predictions exactly once."
        action={<Button variant="secondary" onClick={loadMatches} disabled={loading}><RefreshCw size={13} />Refresh</Button>}
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-[#0e151d] p-4">
        <div>
          <p className="text-xs font-semibold text-slate-200">Started fixtures</p>
          <p className="mt-1 text-[10px] text-slate-500">Scheduled time must have passed before result entry.</p>
        </div>
        <label className="flex items-center gap-2 text-[10px] text-slate-400">
          <input type="checkbox" checked={includeSettled} onChange={(event) => setIncludeSettled(event.target.checked)} className="accent-emerald-300" />
          Show settled results
        </label>
      </div>
      <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0e151d]">
        <DataState loading={loading} error={error} onRetry={loadMatches} empty={!resultMatches.length}>
          <TableShell minWidth="850px">
            <TableHead columns={['Match', 'Sport', 'Status', 'Final score', 'Winner', 'Settlement']} />
            <tbody>
              {resultMatches.map((match) => {
                const settled = match.homeScore != null && match.awayScore != null
                return (
                  <tr key={match.id} className="border-b border-white/[0.045] last:border-0 hover:bg-white/[0.015]">
                    <td className="px-4 py-3.5">
                      <p className="text-xs font-semibold text-slate-200">{match.homeTeamName} <span className="font-normal text-slate-600">vs</span> {match.awayTeamName}</p>
                      <p className="mt-1 text-[9px] text-slate-600">Match #{match.id}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-400">{match.sportName}</td>
                    <td className="px-4 py-3.5"><StatusBadge>{match.status}</StatusBadge></td>
                    <td className="px-4 py-3.5 text-xs tabular-nums text-slate-200">{settled ? `${match.homeScore} – ${match.awayScore}` : '—'}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-400">
                      {match.winningTeamId == null ? (settled ? 'Draw' : '—') : String(match.winningTeamId) === String(match.homeTeamId) ? match.homeTeamName : match.awayTeamName}
                    </td>
                    <td className="px-4 py-3.5">
                      {settled ? (
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-emerald-200"><CheckCircle2 size={13} />Settled</span>
                      ) : (
                        <Button onClick={() => setSelectedMatch(match)}><Trophy size={13} />Declare result</Button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </TableShell>
        </DataState>
      </section>
      {selectedMatch && (
        <ResultDialog
          match={selectedMatch}
          onClose={() => setSelectedMatch(null)}
          onSaved={() => {
            setSelectedMatch(null)
            void loadMatches()
          }}
        />
      )}
    </>
  )
}

function ResultDialog({ match, onClose, onSaved }) {
  const [winningTeamId, setWinningTeamId] = useState('')
  const [homeScore, setHomeScore] = useState('')
  const [awayScore, setAwayScore] = useState('')
  const [error, setError] = useState('')
  const [settlement, setSettlement] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const response = await adminApi.settleMatch(match.id, {
        winning_team_id: winningTeamId,
        home_score: homeScore,
        away_score: awayScore,
      })
      setSettlement(response.settlement)
      window.setTimeout(onSaved, 1200)
    } catch (requestError) {
      setError(getApiError(requestError, 'Could not settle this match.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AdminModal
      title="Declare match result"
      description={`${match.homeTeamName} vs ${match.awayTeamName} · ${match.sportName}`}
      onClose={onClose}
    >
      {settlement ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-emerald-200/10 bg-emerald-200/[0.05] p-4">
            <p className="text-sm font-semibold text-emerald-100">Result settled successfully</p>
            <p className="mt-2 text-xs leading-5 text-slate-400">
              {settlement.predictionsSettled} predictions settled · {settlement.winningPredictions} correct · {settlement.totalPayout} virtual credits paid.
            </p>
          </div>
          <p className="text-[10px] leading-5 text-slate-500">
            The winning team receives 2× the original stake as total payout. Incorrect predictions receive no payout.
          </p>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 gap-3">
            <Field label={`${match.homeTeamName} score`} type="number" min="0" step="0.01" value={homeScore} onChange={(event) => setHomeScore(event.target.value)} required />
            <Field label={`${match.awayTeamName} score`} type="number" min="0" step="0.01" value={awayScore} onChange={(event) => setAwayScore(event.target.value)} required />
          </div>
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-medium text-slate-300">Winning team</span>
            <select value={winningTeamId} onChange={(event) => setWinningTeamId(event.target.value)} required className="h-10 w-full rounded-xl border border-white/[0.09] bg-[#080d12] px-3 text-xs text-white outline-none focus:border-emerald-300/45">
              <option value="">Select winner</option>
              <option value={match.homeTeamId}>{match.homeTeamName}</option>
              <option value={match.awayTeamId}>{match.awayTeamName}</option>
            </select>
          </label>
          <p className="rounded-xl border border-amber-200/[0.08] bg-amber-200/[0.025] px-3.5 py-3 text-[10px] leading-5 text-slate-500">
            This action is final. Match result, prediction statuses, winning credit payouts and ledger entries are committed atomically. Draws are not supported by the settlement API.
          </p>
          <InlineError>{error}</InlineError>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Settling…' : 'Confirm and settle'}</Button>
          </div>
        </form>
      )}
    </AdminModal>
  )
}
