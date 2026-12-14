
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Edit3, Flag, Plus, RefreshCw, Search, Trash2 } from 'lucide-react'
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
} from '../../components/admin/AdminPrimitives.jsx'
import * as adminApi from '../../services/admin.js'
import { getApiError } from '../../services/api.js'

export default function AdminTeamsPage() {
  const [teams, setTeams] = useState([])
  const [sports, setSports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formTeam, setFormTeam] = useState(null)
  const [deleteTeam, setDeleteTeam] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [search, setSearch] = useState('')
  const [sportFilter, setSportFilter] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [teamResult, sportResult] = await Promise.all([
        adminApi.listTeams({ page: 1, limit: 100 }),
        adminApi.listSports({ page: 1, limit: 100 }),
      ])

      setTeams(teamResult.items)
      setSports(sportResult.items)
    } catch (requestError) {
      setError(getApiError(requestError, 'Could not load teams and sports.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    Promise.resolve().then(() => loadData())
  }, [loadData])

  const filteredTeams = useMemo(() => {
    const term = search.trim().toLowerCase()

    return teams.filter((team) => {
      const matchesSport =
        !sportFilter || String(team.sportId) === sportFilter

      const matchesText =
        !term ||
        `${team.name} ${team.shortName} ${team.sportName} ${team.country ?? ''}`
          .toLowerCase()
          .includes(term)

      return matchesSport && matchesText
    })
  }, [search, sportFilter, teams])

  async function confirmDelete() {
    try {
      await adminApi.deleteTeam(deleteTeam.id)
      setDeleteTeam(null)
      setDeleteError('')
      void loadData()
    } catch (requestError) {
      setDeleteError(
        getApiError(requestError, 'Could not delete this team.')
      )
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="Catalog"
        title="Teams"
        description="Create and maintain team records linked to their sport."
        action={
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={loadData}
              disabled={loading}
            >
              <RefreshCw size={13} />
              Refresh
            </Button>

            <Button onClick={() => setFormTeam({ mode: 'create' })}>
              <Plus size={14} />
              Add team
            </Button>
          </div>
        }
      />

      <div className="mb-4 grid gap-2 rounded-2xl border border-white/[0.07] bg-[#0e151d] p-3 sm:grid-cols-[1fr_200px]">
        <label className="flex items-center gap-2 px-1">
          <Search size={15} className="shrink-0 text-slate-600" />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search team, short name, country"
            className="h-9 w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-600"
          />
        </label>

        <SelectField
          label={null}
          value={sportFilter}
          onChange={(event) => setSportFilter(event.target.value)}
        >
          <option value="">All sports</option>

          {sports.map((sport) => (
            <option key={sport.id} value={sport.id}>
              {sport.name}
            </option>
          ))}
        </SelectField>
      </div>

      <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0e151d]">
        <DataState
          loading={loading}
          error={error}
          onRetry={loadData}
          empty={!filteredTeams.length}
        >
          <TableShell minWidth="800px">
            <TableHead
              columns={['Team', 'Sport', 'Country', 'Status', 'Actions']}
            />

            <tbody>
              {filteredTeams.map((team) => (
                <tr
                  key={team.id}
                  className="border-b border-white/[0.045] last:border-0 hover:bg-white/[0.015]"
                >
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-8 place-items-center rounded-lg bg-sky-300/[0.08] text-sky-200">
                        <Flag size={14} />
                      </span>

                      <span>
                        <span className="block text-xs font-semibold text-slate-200">
                          {team.name}
                        </span>

                        <span className="mt-0.5 block text-[9px] uppercase tracking-wide text-slate-600">
                          {team.shortName}
                        </span>
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 text-xs text-slate-400">
                    {team.sportName}
                  </td>

                  <td className="px-4 py-3.5 text-[10px] text-slate-500">
                    {team.country || '—'}
                  </td>

                  <td className="px-4 py-3.5">
                    <StatusBadge>
                      {team.isActive ? 'active' : 'inactive'}
                    </StatusBadge>
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="flex gap-2">
                      <Button
                        variant="secondary"
                        onClick={() =>
                          setFormTeam({ mode: 'edit', team })
                        }
                      >
                        <Edit3 size={13} />
                        Edit
                      </Button>

                      <button
                        aria-label={`Delete ${team.name}`}
                        onClick={() => {
                          setDeleteError('')
                          setDeleteTeam(team)
                        }}
                        className="grid size-9 place-items-center rounded-xl border border-rose-200/10 text-rose-200/70 hover:bg-rose-300/[0.08] hover:text-rose-100"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        </DataState>
      </section>

      {formTeam && (
        <TeamDialog
          form={formTeam}
          sports={sports}
          onClose={() => setFormTeam(null)}
          onSaved={() => {
            setFormTeam(null)
            void loadData()
          }}
        />
      )}

      {deleteTeam && (
        <AdminModal
          title="Delete team?"
          description={`This will delete “${deleteTeam.name}” only if no match or prediction depends on it.`}
          onClose={() => setDeleteTeam(null)}
        >
          <InlineError>{deleteError}</InlineError>

          <div className="mt-5 flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setDeleteTeam(null)}
            >
              Cancel
            </Button>

            <Button variant="danger" onClick={confirmDelete}>
              <Trash2 size={13} />
              Delete team
            </Button>
          </div>
        </AdminModal>
      )}
    </>
  )
}

function TeamDialog({ form, sports, onClose, onSaved }) {
  const team = form.team

  const [sportId, setSportId] = useState(
    String(team?.sportId ?? sports[0]?.id ?? '')
  )

  const [name, setName] = useState(team?.name ?? '')
  const [shortName, setShortName] = useState(team?.shortName ?? '')
  const [country, setCountry] = useState(team?.country ?? '')
  const [logoUrl, setLogoUrl] = useState(team?.logoUrl ?? '')

  const [isActive, setIsActive] = useState(
    team?.isActive === false || team?.isActive === 0
      ? false
      : true
  )

  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    setSubmitting(true)
    setError('')

    try {
      const payload = {
        sportId,
        name: name.trim(),
        shortName: shortName.trim(),
        country: country.trim() || null,
        logoUrl: logoUrl.trim() || null,

        // Always send a real boolean to the backend.
        isActive: isActive === true || isActive === 1 || isActive === '1',
      }

      if (form.mode === 'edit') {
        await adminApi.updateTeam(team.id, payload)
      } else {
        await adminApi.createTeam(payload)
      }

      onSaved()
    } catch (requestError) {
      setError(
        getApiError(requestError, 'Could not save this team.')
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AdminModal
      title={form.mode === 'edit' ? 'Edit team' : 'Add a team'}
      onClose={onClose}
    >
      {!sports.length ? (
        <InlineError>
          Create a sport category before adding teams.
        </InlineError>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          <SelectField
            label="Sport"
            value={sportId}
            onChange={(event) => setSportId(event.target.value)}
            required
          >
            {sports.map((sport) => (
              <option key={sport.id} value={sport.id}>
                {sport.name}
              </option>
            ))}
          </SelectField>

          <Field
            label="Team name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={120}
            required
          />

          <Field
            label="Short name"
            value={shortName}
            onChange={(event) => setShortName(event.target.value)}
            maxLength={24}
            required
          />

          <Field
            label="Country (optional)"
            value={country}
            onChange={(event) => setCountry(event.target.value)}
            maxLength={80}
          />

          <Field
            label="Logo URL (optional)"
            type="url"
            value={logoUrl}
            onChange={(event) => setLogoUrl(event.target.value)}
            maxLength={2048}
          />

          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="accent-emerald-300"
            />

            Active and available for matches
          </label>

          <InlineError>{error}</InlineError>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
            >
              Cancel
            </Button>

            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving…' : 'Save team'}
            </Button>
          </div>
        </form>
      )}
    </AdminModal>
  )
}
