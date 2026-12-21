import { AlertTriangle, CheckCircle2, Info, Loader2, ShieldAlert } from 'lucide-react'

export function Spinner({ label = 'Loading...' }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
      <Loader2 className="h-4 w-4 animate-spin" /> {label}
    </div>
  )
}

export function ErrorBox({ message, onRetry }) {
  if (!message) return null
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="flex-1">{message}</div>
      {onRetry && <button className="font-medium underline" onClick={onRetry}>Retry</button>}
    </div>
  )
}

export function SuccessBox({ message }) {
  if (!message) return null
  return (
    <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
      <CheckCircle2 className="h-4 w-4" /> {message}
    </div>
  )
}

export function EmptyState({ icon: Icon = Info, title, children }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-10 text-center">
      <div className="mb-3 rounded-full bg-brand-50 p-3 text-brand-600"><Icon className="h-5 w-5" /></div>
      <p className="font-medium text-slate-800">{title}</p>
      {children && <div className="mt-1 max-w-md text-sm text-slate-500">{children}</div>}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions}
    </div>
  )
}

const STATUS_STYLES = {
  HIGH: 'bg-rose-50 text-rose-700 ring-rose-200',
  LOW: 'bg-amber-50 text-amber-700 ring-amber-200',
  NORMAL: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  UNKNOWN: 'bg-slate-100 text-slate-600 ring-slate-200',
  PROCESSED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  PROCESSING: 'bg-blue-50 text-blue-700 ring-blue-200',
  UPLOADED: 'bg-slate-100 text-slate-600 ring-slate-200',
  FAILED: 'bg-rose-50 text-rose-700 ring-rose-200',
}
const STATUS_LABELS = { HIGH: 'High', LOW: 'Low', NORMAL: 'In range', UNKNOWN: 'No range', PROCESSED: 'Processed', PROCESSING: 'Processing', UPLOADED: 'Uploaded', FAILED: 'Failed' }

export function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLES[status] || STATUS_STYLES.UNKNOWN}`}>
      {STATUS_LABELS[status] || status}
    </span>
  )
}

export function SimulatedBanner({ reason }) {
  return (
    <div role="note" className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800">
      <Info className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        <strong>Simulated response - not AI analysis.</strong> {reason || 'No AI model was used to produce this text.'}
      </div>
    </div>
  )
}

export function Disclaimer({ className = '' }) {
  return (
    <div role="note" className={`flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800 ${className}`}>
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
      <p>
        MediMind AI is for education and information only. It does not diagnose, treat or replace a doctor. Never change medication or
        treatment without your clinician. In an emergency, contact your local emergency number.
      </p>
    </div>
  )
}

export function formatValue(p) {
  return `${p.value ?? p.valueNumeric} ${p.unit || ''}`.trim()
}

export function formatRange(p) {
  const lo = p.refLow, hi = p.refHigh
  if (lo != null && hi != null) return `${lo} - ${hi}`
  if (hi != null) return `< ${hi}`
  if (lo != null) return `> ${lo}`
  return 'not given in report'
}

export function formatDate(d) {
  if (!d) return '-'
  return new Date(d.length === 10 ? `${d}T00:00:00` : d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}
