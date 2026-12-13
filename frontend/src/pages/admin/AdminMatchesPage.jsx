import { useCallback, useEffect, useMemo, useState } from 'react'
import { CalendarClock, Edit3, Plus, RefreshCw, Search } from 'lucide-react'
import {
  AdminModal,
  Button,
  DataState,
  Field,
  InlineError,
  PageHeading,
  SelectField,
  StatusBadge,
  TableHead,
  TableShell,
  TextAreaField,
} from '../../components/admin/AdminPrimitives.jsx'
import * as adminApi from '../../services/admin.js'
import { getApiError } from '../../services/api.js'

const MATCH_STATUSES = ['scheduled', 'live', 'completed', 'postponed', 'cancelled']

function toLocalDateTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

export default function AdminMatchesPage() {
  const [matches, setMatches] = useState([])
  const [sports, setSports] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formMatch, setFormMatch] = useState(null)
  const [updatingId, setUpdatingId] = useState(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [matchResult, sportResult] = await Promise.all([
        adminApi.listMatches({ page: 1, limit: 100, ...(statusFilter ? { status: statusFilter } : {}) }),
        adminApi.listSports({ page: 1, limit: 100 }),
      ])
      setMatches(matchResult.items)
      setSports(sportResult.items)
    } catch (requestError) {
      setError(getApiError(requestError, 'Could not load matches.'))
    } finally {
      setLoading(false)
    }
  }, [statusFilter])

  useEffect(() => {
    Promise.resolve().then(() => loadData())
  }, [loadData])

  const filteredMatches = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return matches
    return matches.filter((match) =>
      `${match.homeTeamName} ${match.awayTeamName} ${match.sportName} ${match.id}`.toLowerCase().includes(term),
    )
  }, [matches, search])

  async function changeStatus(matchId, status) {
    setUpdatingId(matchId)
    setError('')
    try {
      await adminApi.updateMatchStatus(matchId, status)
      await loadData()
    } catch (requestError) {
      setError(getApiError(requestError, 'Could not update match status.'))
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="Fixtures"
        title="Match management"
        description="Create fixtures, choose teams within a sport, set kickoff times and manage status."
        action={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={loadData} disabled={loading}><RefreshCw size={13} />Refresh</Button>
            <Button onClick={() => setFormMatch({ mode: 'create' })}><Plus size={14} />Schedule match</Button>
          </div>
        }
      />
      <div className="mb-4 grid gap-3 rounded-2xl border border-white/[0.07] bg-[#0e151d] p-4 sm:grid-cols-[200px_1fr_auto]">
        <SelectField className="w-full sm:w-48" label="Status filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="">All statuses</option>
          {MATCH_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
        </SelectField>
        <label className="relative block">
          <span className="mb-1.5 block text-[11px] font-medium text-slate-300">Search matches</span>
          <Search size={14} className="absolute left-3 top-[34px] text-slate-600" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Team, sport or match ID" className="h-10 w-full rounded-xl border border-white/[0.09] bg-[#080d12] pl-9 pr-3 text-xs text-white outline-none placeholder:text-slate-600 focus:border-emerald-300/45" />
        </label>
        <p className="self-end pb-2 text-[10px] text-slate-500">{filteredMatches.length} matches · first 100 loaded</p>
      </div>
      <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0e151d]">
        <DataState loading={loading} error={error} onRetry={loadData} empty={!filteredMatches.length}>
          <TableShell minWidth="980px">
            <TableHead columns={['Fixture', 'Sport', 'Schedule', 'Result', 'Status', 'Change status', 'Actions']} />
            <tbody>
              {filteredMatches.map((match) => (
                <tr key={match.id} className="border-b border-white/[0.045] last:border-0 hover:bg-white/[0.015]">
                  <td className="px-4 py-3.5">
                    <p className="text-xs font-semibold text-slate-200">{match.homeTeamName} <span className="font-normal text-slate-600">vs</span> {match.awayTeamName}</p>
                    <p className="mt-1 text-[9px] text-slate-600">Match #{match.id}</p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-400">{match.sportName}</td>
                  <td className="px-4 py-3.5 text-[10px] text-slate-400">{formatDate(match.scheduledAt)}</td>
                  <td className="px-4 py-3.5 text-xs text-slate-300">
                    {match.homeScore == null ? '—' : `${match.homeScore} – ${match.awayScore}`}
                  </td>
                  <td className="px-4 py-3.5"><StatusBadge>{match.status}</StatusBadge></td>
                  <td className="px-4 py-3.5">
                    <select
                      aria-label={`Status for match ${match.id}`}
                      value={match.status}
                      disabled={updatingId === match.id}
                      onChange={(event) => changeStatus(match.id, event.target.value)}
                      className="h-9 rounded-lg border border-white/[0.08] bg-[#080d12] px-2 text-[10px] text-slate-300 outline-none focus:border-emerald-300/40 disabled:opacity-50"
                    >
                      {MATCH_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-3.5">
                    <Button variant="secondary" onClick={() => setFormMatch({ mode: 'edit', match })}>
                      <Edit3 size={13} />Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        </DataState>
      </section>
      {formMatch && (
        <MatchDialog
          form={formMatch}
          sports={sports}
          onClose={() => setFormMatch(null)}
          onSaved={() => {
            setFormMatch(null)
            void loadData()
          }}
        />
      )}
    </>
  )
}

function MatchDialog({ form, sports, onClose, onSaved }) {
  const match = form.match
  const [sportId, setSportId] = useState(String(match?.sportId ?? sports[0]?.id ?? ''))
  const [homeTeamId, setHomeTeamId] = useState(String(match?.homeTeamId ?? ''))
  const [awayTeamId, setAwayTeamId] = useState(String(match?.awayTeamId ?? ''))
  const [scheduledAt, setScheduledAt] = useState(toLocalDateTime(match?.scheduledAt))
  const [venue, setVenue] = useState(match?.venue ?? '')
  const [details, setDetails] = useState(match?.details ?? '')
  const [teams, setTeams] = useState([])
  const [loadingTeams, setLoadingTeams] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(() => {
        if (active) setLoadingTeams(true)
        return adminApi.listTeams({ page: 1, limit: 100, ...(sportId ? { sportId } : {}) })
      })
      .then((result) => {
        if (active) setTeams(result.items)
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError, 'Could not load teams for this sport.'))
      })
      .finally(() => {
        if (active) setLoadingTeams(false)
      })
    return () => {
      active = false
    }
  }, [sportId])

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const payload = {
        sportId,
        homeTeamId,
        awayTeamId,
        scheduledAt: new Date(scheduledAt).toISOString(),
        venue: venue.trim() || null,
        details: details.trim() || null,
      }
      if (form.mode === 'edit') await adminApi.updateMatch(match.id, payload)
      else await adminApi.createMatch(payload)
      onSaved()
    } catch (requestError) {
      setError(getApiError(requestError, 'Could not save this match.'))
    } finally {
      setSubmitting(false)
    }
  }

  const selectableTeams = teams.filter((team) => team.isActive || [String(homeTeamId), String(awayTeamId)].includes(String(team.id)))

  return (
    <AdminModal
      title={form.mode === 'edit' ? 'Edit match' : 'Schedule a match'}
      description="Both teams must belong to the selected sport. Schedule must be in the future."
      onClose={onClose}
      wide
    >
      {!sports.length ? (
        <InlineError>Create a sports category before scheduling a match.</InlineError>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          <SelectField
            label="Sport"
            value={sportId}
            onChange={(event) => {
              setSportId(event.target.value)
              setHomeTeamId('')
              setAwayTeamId('')
            }}
            required
          >
            {sports.map((sport) => <option key={sport.id} value={sport.id}>{sport.name}</option>)}
          </SelectField>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="Home team" value={homeTeamId} onChange={(event) => setHomeTeamId(event.target.value)} required disabled={loadingTeams}>
              <option value="">{loadingTeams ? 'Loading teams…' : 'Select home team'}</option>
              {selectableTeams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
            </SelectField>
            <SelectField label="Away team" value={awayTeamId} onChange={(event) => setAwayTeamId(event.target.value)} required disabled={loadingTeams}>
              <option value="">{loadingTeams ? 'Loading teams…' : 'Select away team'}</option>
              {selectableTeams.map((team) => <option key={team.id} value={team.id} disabled={String(team.id) === homeTeamId}>{team.name}</option>)}
            </SelectField>
          </div>
          {!loadingTeams && teams.length < 2 && <p className="text-[10px] text-amber-200">At least two teams must be registered for this sport.</p>}
          <Field label="Kickoff date and time" type="datetime-local" value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} required />
          <Field label="Venue (optional)" value={venue} onChange={(event) => setVenue(event.target.value)} maxLength={160} />
          <TextAreaField label="Match details (optional)" value={details} onChange={(event) => setDetails(event.target.value)} maxLength={65000} />
          <div className="flex items-start gap-2 rounded-xl border border-sky-200/[0.08] bg-sky-200/[0.025] px-3 py-2.5 text-[10px] leading-4 text-slate-500">
            <CalendarClock size={13} className="mt-0.5 shrink-0 text-sky-200/70" />
            Saving a schedule updates fixture details only. Change match status from the match table.
          </div>
          <InlineError>{error}</InlineError>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={submitting || loadingTeams || teams.length < 2}>{submitting ? 'Saving…' : 'Save match'}</Button>
          </div>
        </form>
      )}
    </AdminModal>
  )
}
