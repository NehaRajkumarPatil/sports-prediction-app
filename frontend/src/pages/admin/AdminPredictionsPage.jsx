import { useCallback, useEffect, useState } from 'react'
import { ClipboardList, RefreshCw, Search } from 'lucide-react'
import {
  Button,
  DataState,
  PageHeading,
  SelectField,
  StatusBadge,
  TableHead,
  TableShell,
} from '../../components/admin/AdminPrimitives.jsx'
import * as adminApi from '../../services/admin.js'
import { getApiError } from '../../services/api.js'

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

export default function AdminPredictionsPage() {
  const [status, setStatus] = useState('')
  const [matchIdInput, setMatchIdInput] = useState('')
  const [matchId, setMatchId] = useState('')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadPredictions = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setResult(
        await adminApi.listPredictions({
          page,
          limit: 20,
          ...(status ? { status } : {}),
          ...(matchId ? { match_id: matchId } : {}),
        }),
      )
    } catch (requestError) {
      setError(getApiError(requestError, 'Could not load predictions.'))
    } finally {
      setLoading(false)
    }
  }, [matchId, page, status])

  useEffect(() => {
    Promise.resolve().then(() => loadPredictions())
  }, [loadPredictions])

  function applyFilters(event) {
    event.preventDefault()
    setPage(1)
    setMatchId(matchIdInput.trim())
  }

  return (
    <>
      <PageHeading
        eyebrow="Reporting"
        title="Prediction activity"
        description="Review users’ picks, virtual stakes, outcomes and associated match details."
        action={<Button variant="secondary" onClick={loadPredictions} disabled={loading}><RefreshCw size={13} />Refresh</Button>}
      />
      <form onSubmit={applyFilters} className="mb-4 flex flex-wrap items-end gap-3 rounded-2xl border border-white/[0.07] bg-[#0e151d] p-4">
        <SelectField className="w-full sm:w-44" label="Outcome" value={status} onChange={(event) => { setPage(1); setStatus(event.target.value) }}>
          <option value="">All outcomes</option>
          <option value="pending">Pending</option>
          <option value="won">Won</option>
          <option value="lost">Lost</option>
        </SelectField>
        <label className="relative min-w-[180px] flex-1 sm:max-w-xs">
          <span className="mb-1.5 block text-[11px] font-medium text-slate-300">Match ID</span>
          <Search size={14} className="absolute left-3 top-[34px] text-slate-600" />
          <input
            type="text"
            inputMode="numeric"
            pattern="[1-9][0-9]*"
            value={matchIdInput}
            onChange={(event) => setMatchIdInput(event.target.value)}
            placeholder="Filter by match"
            className="h-10 w-full rounded-xl border border-white/[0.09] bg-[#080d12] pl-9 pr-3 text-xs text-white outline-none placeholder:text-slate-600 focus:border-emerald-300/45"
          />
        </label>
        <Button type="submit"><ClipboardList size={13} />Apply filters</Button>
        <p className="pb-2 text-[10px] text-slate-500">{result?.pagination.total ?? 0} predictions</p>
      </form>

      <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0e151d]">
        <DataState loading={loading} error={error} onRetry={loadPredictions} empty={!result?.items.length}>
          <TableShell minWidth="1040px">
            <TableHead columns={['User', 'Match', 'Picked team', 'Virtual stake', 'Status', 'Score', 'Submitted']} />
            <tbody>
              {result?.items.map((prediction) => (
                <tr key={prediction.id} className="border-b border-white/[0.045] last:border-0 hover:bg-white/[0.015]">
                  <td className="px-4 py-3.5">
                    <p className="text-xs font-semibold text-slate-200">{prediction.userName}</p>
                    <p className="mt-1 text-[9px] text-slate-600">{prediction.userEmail}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="text-xs text-slate-300">{prediction.homeTeamName} <span className="text-slate-600">vs</span> {prediction.awayTeamName}</p>
                    <p className="mt-1 text-[9px] text-slate-600">{prediction.sportName} · #{prediction.matchId}</p>
                  </td>
                  <td className="px-4 py-3.5 text-xs font-medium text-slate-300">{prediction.selectedTeamName}</td>
                  <td className="px-4 py-3.5 text-xs tabular-nums text-slate-200">{Number(prediction.creditsUsed).toFixed(2)} cr</td>
                  <td className="px-4 py-3.5"><StatusBadge>{prediction.status}</StatusBadge></td>
                  <td className="px-4 py-3.5 text-xs tabular-nums text-slate-400">
                    {prediction.homeScore == null ? '—' : `${prediction.homeScore} – ${prediction.awayScore}`}
                  </td>
                  <td className="px-4 py-3.5 text-[10px] text-slate-500">{formatDate(prediction.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        </DataState>
      </section>
      {result?.pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-[10px] text-slate-500">
          <span>Page {page} of {result.pagination.totalPages}</span>
          <div className="flex gap-2">
            <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
            <Button variant="secondary" disabled={page >= result.pagination.totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button>
          </div>
        </div>
      )}
    </>
  )
}
