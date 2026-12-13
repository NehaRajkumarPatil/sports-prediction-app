import { AlertCircle, LoaderCircle, RefreshCw, X } from 'lucide-react'

export function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300">{eyebrow}</p>
        )}
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-white sm:text-[30px]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-xs leading-5 text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function Button({ children, variant = 'primary', className = '', ...props }) {
  const styles =
    variant === 'secondary'
      ? 'border border-white/[0.09] bg-white/[0.03] text-slate-200 hover:bg-white/[0.07]'
      : variant === 'danger'
        ? 'border border-rose-200/10 bg-rose-300/[0.08] text-rose-200 hover:bg-rose-300/[0.14]'
        : 'bg-emerald-300 text-[#07100c] hover:bg-emerald-200'
  return (
    <button
      {...props}
      className={`inline-flex min-h-9 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`}
    >
      {children}
    </button>
  )
}

export function IconButton({ label, children, className = '', ...props }) {
  return (
    <button
      {...props}
      aria-label={label}
      title={label}
      className={`grid size-8 place-items-center rounded-lg border border-white/[0.07] text-slate-400 transition hover:border-white/15 hover:bg-white/[0.04] hover:text-white disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  )
}

export function Field({ label, hint, className = '', ...props }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1.5 block text-[11px] font-medium text-slate-300">{label}</span>}
      <input
        {...props}
        className={`h-10 w-full rounded-xl border border-white/[0.09] bg-[#080d12] px-3 text-xs text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-300/45 focus:ring-4 focus:ring-emerald-300/[0.06] ${props.className ?? ''}`}
      />
      {hint && <span className="mt-1.5 block text-[10px] leading-4 text-slate-600">{hint}</span>}
    </label>
  )
}

export function SelectField({ label, children, className = '', ...props }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1.5 block text-[11px] font-medium text-slate-300">{label}</span>}
      <select
        {...props}
        className="h-10 w-full rounded-xl border border-white/[0.09] bg-[#080d12] px-3 text-xs text-white outline-none transition focus:border-emerald-300/45 focus:ring-4 focus:ring-emerald-300/[0.06]"
      >
        {children}
      </select>
    </label>
  )
}

export function TextAreaField({ label, className = '', ...props }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1.5 block text-[11px] font-medium text-slate-300">{label}</span>}
      <textarea
        {...props}
        className="min-h-24 w-full resize-y rounded-xl border border-white/[0.09] bg-[#080d12] px-3 py-2.5 text-xs text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-300/45 focus:ring-4 focus:ring-emerald-300/[0.06]"
      />
    </label>
  )
}

export function DataState({ loading, error, onRetry, empty, children }) {
  if (loading) {
    return (
      <div className="flex min-h-44 items-center justify-center gap-2 text-xs text-slate-500">
        <LoaderCircle size={16} className="animate-spin text-emerald-300" />
        Loading live data…
      </div>
    )
  }
  if (error) {
    return (
      <div className="flex min-h-44 flex-col items-center justify-center px-5 text-center">
        <AlertCircle size={18} className="text-rose-300" />
        <p className="mt-3 max-w-lg text-xs leading-5 text-rose-200" role="alert">{error}</p>
        <Button className="mt-4" variant="secondary" onClick={onRetry}>
          <RefreshCw size={13} />
          Retry
        </Button>
      </div>
    )
  }
  if (empty) {
    return (
      <div className="flex min-h-44 flex-col items-center justify-center px-5 text-center text-xs text-slate-500">
        No records found.
      </div>
    )
  }
  return children
}

export function AdminModal({ title, description, children, onClose, wide = false }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      role="presentation"
    >
      <section
        aria-labelledby="admin-modal-title"
        aria-modal="true"
        className={`max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-[#0e151d] p-5 shadow-[0_30px_100px_rgba(0,0,0,0.65)] sm:rounded-3xl sm:p-7 ${wide ? 'max-w-2xl' : 'max-w-lg'}`}
        role="dialog"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="admin-modal-title" className="text-lg font-semibold text-white">{title}</h2>
            {description && <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>}
          </div>
          <button
            aria-label="Close dialog"
            onClick={onClose}
            className="grid size-8 shrink-0 place-items-center rounded-lg border border-white/[0.07] text-slate-400 hover:text-white"
          >
            <X size={15} />
          </button>
        </div>
        {children}
      </section>
    </div>
  )
}

export function TableShell({ children, minWidth = '760px' }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left" style={{ minWidth }}>
        {children}
      </table>
    </div>
  )
}

export function TableHead({ columns }) {
  return (
    <thead>
      <tr className="border-b border-white/[0.07] bg-white/[0.015]">
        {columns.map((column) => (
          <th
            key={column}
            className="px-4 py-3 text-[9px] font-bold uppercase tracking-[0.15em] text-slate-600"
          >
            {column}
          </th>
        ))}
      </tr>
    </thead>
  )
}

export function StatusBadge({ children }) {
  const key = String(children ?? '').toLowerCase()
  const color =
    key === 'completed' || key === 'won' || key === 'active' || key === 'scheduled'
      ? 'border-emerald-200/10 bg-emerald-200/[0.06] text-emerald-200'
      : key === 'live' || key === 'pending' || key === 'admin'
        ? 'border-amber-200/10 bg-amber-200/[0.06] text-amber-200'
        : key === 'lost' || key === 'cancelled'
          ? 'border-rose-200/10 bg-rose-200/[0.06] text-rose-200'
          : 'border-white/[0.08] bg-white/[0.025] text-slate-400'
  return (
    <span className={`inline-flex rounded-full border px-2 py-1 text-[9px] font-semibold capitalize ${color}`}>
      {children}
    </span>
  )
}

export function InlineError({ children }) {
  if (!children) return null
  return (
    <p className="rounded-xl border border-rose-300/15 bg-rose-300/[0.07] px-3.5 py-3 text-xs leading-5 text-rose-200" role="alert">
      {children}
    </p>
  )
}

export function InlineSuccess({ children }) {
  if (!children) return null
  return (
    <p className="rounded-xl border border-emerald-200/10 bg-emerald-200/[0.05] px-3.5 py-3 text-xs leading-5 text-emerald-100" role="status">
      {children}
    </p>
  )
}
