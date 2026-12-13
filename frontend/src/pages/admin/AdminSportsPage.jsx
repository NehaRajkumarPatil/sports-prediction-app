import { useCallback, useEffect, useMemo, useState } from 'react'
import { Edit3, Plus, RefreshCw, Search, Trash2, Trophy } from 'lucide-react'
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
  TextAreaField,
} from '../../components/admin/AdminPrimitives.jsx'
import * as adminApi from '../../services/admin.js'
import { getApiError } from '../../services/api.js'

export default function AdminSportsPage() {
  const [sports, setSports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formSport, setFormSport] = useState(null)
  const [deleteSport, setDeleteSport] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')

  const loadSports = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await adminApi.listSports({ page: 1, limit: 100 })
      setSports(result.items)
    } catch (requestError) {
      setError(getApiError(requestError, 'Could not load sports.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    Promise.resolve().then(() => loadSports())
  }, [loadSports])

  const filteredSports = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return sports
    return sports.filter((sport) =>
      `${sport.name} ${sport.slug} ${sport.description ?? ''}`.toLowerCase().includes(term),
    )
  }, [search, sports])

  async function confirmDelete() {
    try {
      await adminApi.deleteSport(deleteSport.id)
      setDeleteSport(null)
      setDeleteError('')
      setNotice('Sport deleted.')
      void loadSports()
    } catch (requestError) {
      setDeleteError(getApiError(requestError, 'Could not delete this sport.'))
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="Catalog"
        title="Sports"
        description="Manage the active categories shown to players."
        action={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={loadSports} disabled={loading}><RefreshCw size={13} />Refresh</Button>
            <Button onClick={() => setFormSport({ mode: 'create' })}><Plus size={14} />Add sport</Button>
          </div>
        }
      />
      {notice && <p className="mb-4 rounded-xl border border-emerald-200/10 bg-emerald-200/[0.05] px-4 py-3 text-xs text-emerald-100" role="status">{notice}</p>}
      <div className="mb-4 flex items-center gap-2 rounded-2xl border border-white/[0.07] bg-[#0e151d] px-3.5">
        <Search size={15} className="shrink-0 text-slate-600" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search sports by name or slug"
          className="h-11 w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-600"
        />
      </div>
      <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0e151d]">
        <DataState loading={loading} error={error} onRetry={loadSports} empty={!filteredSports.length}>
          <TableShell minWidth="720px">
            <TableHead columns={['Sport', 'Slug', 'Status', 'Description', 'Actions']} />
            <tbody>
              {filteredSports.map((sport) => (
                <tr key={sport.id} className="border-b border-white/[0.045] last:border-0 hover:bg-white/[0.015]">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-8 place-items-center rounded-lg bg-emerald-300/[0.08] text-emerald-200"><Trophy size={15} /></span>
                      <span className="text-xs font-semibold text-slate-200">{sport.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-[10px] text-slate-500">{sport.slug}</td>
                  <td className="px-4 py-3.5"><StatusBadge>{sport.isActive ? 'active' : 'inactive'}</StatusBadge></td>
                  <td className="max-w-[200px] truncate px-4 py-3.5 text-[10px] text-slate-500">{sport.description || '—'}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex gap-2">
                      <Button variant="secondary" onClick={() => setFormSport({ mode: 'edit', sport })}><Edit3 size={13} />Edit</Button>
                      <button
                        aria-label={`Delete ${sport.name}`}
                        onClick={() => {
                          setDeleteError('')
                          setDeleteSport(sport)
                        }}
                        className="grid size-9 place-items-center rounded-xl border border-rose-200/10 text-rose-200/70 transition hover:bg-rose-300/[0.08] hover:text-rose-100"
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

      {formSport && (
        <SportDialog
          form={formSport}
          onClose={() => setFormSport(null)}
          onSaved={() => {
            setFormSport(null)
            setNotice(formSport.mode === 'edit' ? 'Sport updated.' : 'Sport created.')
            void loadSports()
          }}
        />
      )}
      {deleteSport && (
        <AdminModal title="Delete sport?" description={`This will delete “${deleteSport.name}” if no teams or matches depend on it.`} onClose={() => setDeleteSport(null)}>
          <InlineError>{deleteError}</InlineError>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleteSport(null)}>Cancel</Button>
            <Button variant="danger" onClick={confirmDelete}><Trash2 size={13} />Delete sport</Button>
          </div>
        </AdminModal>
      )}
    </>
  )
}

function SportDialog({ form, onClose, onSaved }) {
  const sport = form.sport
  const [name, setName] = useState(sport?.name ?? '')
  const [slug, setSlug] = useState(sport?.slug ?? '')
  const [description, setDescription] = useState(sport?.description ?? '')
  const [isActive, setIsActive] = useState(sport?.isActive ?? true)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim().toLowerCase(),
        description: description.trim() || null,
        isActive,
      }
      if (form.mode === 'edit') await adminApi.updateSport(sport.id, payload)
      else await adminApi.createSport(payload)
      onSaved()
    } catch (requestError) {
      setError(getApiError(requestError, 'Could not save this sport.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AdminModal title={form.mode === 'edit' ? 'Edit sport' : 'Add a sport'} description="Sport names and slugs must be unique." onClose={onClose}>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <Field label="Name" value={name} onChange={(event) => {
          setName(event.target.value)
          if (form.mode === 'create' && !slug) setSlug(event.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))
        }} maxLength={80} required />
        <Field label="URL slug" value={slug} onChange={(event) => setSlug(event.target.value)} maxLength={80} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" required />
        <TextAreaField label="Description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={500} />
        <label className="flex items-center gap-2 text-xs text-slate-300">
          <input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} className="accent-emerald-300" />
          Active and visible to players
        </label>
        <InlineError>{error}</InlineError>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Save sport'}</Button>
        </div>
      </form>
    </AdminModal>
  )
}
