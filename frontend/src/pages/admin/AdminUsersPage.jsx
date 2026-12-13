import { useCallback, useEffect, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, CircleDollarSign, Search } from 'lucide-react'
import {
  AdminModal,
  Button,
  DataState,
  Field,
  InlineError,
  InlineSuccess,
  PageHeading,
  SelectField,
  StatusBadge,
  TableHead,
  TableShell,
} from '../../components/admin/AdminPrimitives.jsx'
import * as adminApi from '../../services/admin.js'
import { getApiError } from '../../services/api.js'

function formatCredits(value) {
  return Number(value ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value))
}

export default function AdminUsersPage() {
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedUser, setSelectedUser] = useState(null)

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setResult(
        await adminApi.listUsers({
          page,
          limit: 20,
          ...(role ? { role } : {}),
          ...(query.trim() ? { search: query.trim() } : {}),
        }),
      )
    } catch (requestError) {
      setError(getApiError(requestError, 'Could not load users.'))
    } finally {
      setLoading(false)
    }
  }, [page, query, role])

  useEffect(() => {
    Promise.resolve().then(() => loadUsers())
  }, [loadUsers])

  return (
    <>
      <PageHeading
        eyebrow="Accounts"
        title="Users & virtual credits"
        description="Search accounts, view current virtual balances, and record audited credit adjustments."
      />
      <div className="mb-4 flex flex-wrap items-end gap-3 rounded-2xl border border-white/[0.07] bg-[#0e151d] p-4">
        <label className="relative min-w-[220px] flex-1">
          <span className="mb-1.5 block text-[11px] font-medium text-slate-300">Search accounts</span>
          <Search size={15} className="absolute left-3 top-[34px] text-slate-600" />
          <input
            value={query}
            onChange={(event) => {
              setPage(1)
              setQuery(event.target.value)
            }}
            placeholder="Name or email"
            className="h-10 w-full rounded-xl border border-white/[0.09] bg-[#080d12] pl-9 pr-3 text-xs text-white outline-none placeholder:text-slate-600 focus:border-emerald-300/45"
          />
        </label>
        <SelectField
          className="w-full sm:w-40"
          label="Role"
          value={role}
          onChange={(event) => {
            setPage(1)
            setRole(event.target.value)
          }}
        >
          <option value="">All roles</option>
          <option value="user">User</option>
          <option value="admin">Admin</option>
        </SelectField>
        <p className="pb-2 text-[10px] text-slate-500">
          {result?.pagination.total ?? 0} accounts
        </p>
      </div>

      <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0e151d]">
        <DataState loading={loading} error={error} onRetry={loadUsers} empty={!result?.items.length}>
          <TableShell minWidth="820px">
            <TableHead columns={['Account', 'Role', 'Virtual balance', 'Joined', 'Actions']} />
            <tbody>
              {result?.items.map((user) => (
                <tr key={user.id} className="border-b border-white/[0.045] last:border-0 hover:bg-white/[0.015]">
                  <td className="px-4 py-3.5">
                    <p className="text-xs font-semibold text-slate-200">{user.name}</p>
                    <p className="mt-1 text-[10px] text-slate-500">{user.email}</p>
                  </td>
                  <td className="px-4 py-3.5"><StatusBadge>{user.role}</StatusBadge></td>
                  <td className="px-4 py-3.5 text-xs font-semibold tabular-nums text-slate-200">
                    {formatCredits(user.virtualCredits)} <span className="text-[9px] font-normal text-slate-600">cr</span>
                  </td>
                  <td className="px-4 py-3.5 text-[10px] text-slate-500">{formatDate(user.createdAt)}</td>
                  <td className="px-4 py-3.5">
                    <Button variant="secondary" onClick={() => setSelectedUser(user)}>
                      <CircleDollarSign size={13} />
                      Adjust credits
                    </Button>
                  </td>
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

      {selectedUser && (
        <CreditAdjustmentDialog
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onSaved={() => {
            setSelectedUser(null)
            loadUsers()
          }}
        />
      )}
    </>
  )
}

function CreditAdjustmentDialog({ user, onClose, onSaved }) {
  const [direction, setDirection] = useState('credit')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setSuccess('')
    try {
      const { user: updatedUser, transaction } = await adminApi.adjustUserCredits(user.id, {
        direction,
        amount,
        reason: reason.trim(),
      })
      setSuccess(
        `${transaction.direction === 'credit' ? 'Added' : 'Deducted'} ${formatCredits(transaction.amount)} virtual credits. New balance: ${formatCredits(updatedUser.virtualCredits)}.`,
      )
      window.setTimeout(onSaved, 900)
    } catch (requestError) {
      setError(getApiError(requestError, 'Could not apply this adjustment.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AdminModal
      title="Adjust virtual credits"
      description={`Account: ${user.name} · current balance ${formatCredits(user.virtualCredits)} credits`}
      onClose={onClose}
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        <SelectField label="Adjustment type" value={direction} onChange={(event) => setDirection(event.target.value)}>
          <option value="credit">Add credits</option>
          <option value="debit">Deduct credits</option>
        </SelectField>
        <Field
          label="Amount"
          type="number"
          min="0.01"
          step="0.01"
          inputMode="decimal"
          placeholder="0.00"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          required
        />
        <Field
          label="Reason (required for audit history)"
          type="text"
          minLength={3}
          maxLength={255}
          placeholder="Describe the approved adjustment"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          required
        />
        <div className="rounded-xl border border-sky-200/[0.08] bg-sky-200/[0.025] px-3.5 py-3 text-[10px] leading-5 text-slate-500">
          This only changes a virtual simulation balance. It does not involve payment, withdrawal or redemption. Every adjustment is recorded with the administrator and reason.
        </div>
        <InlineError>{error}</InlineError>
        <InlineSuccess>{success}</InlineSuccess>
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={submitting}>
            {direction === 'credit' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {submitting ? 'Applying…' : 'Apply adjustment'}
          </Button>
        </div>
      </form>
    </AdminModal>
  )
}
