
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Download, FileText, Trash2, UploadCloud, Search,
  CalendarDays, FileCheck2, Activity, Filter,
  FileImage, FilePlus2, ShieldCheck, Sparkles
} from 'lucide-react'
import { documentApi, errorMessage } from '../api/client.js'
import { useAsync } from '../components/hooks.js'
import {
  EmptyState, ErrorBox, formatDate, PageHeader,
  Spinner, StatusBadge, SuccessBox
} from '../components/ui.jsx'

const TYPES = [
  ['LAB_REPORT', 'Lab report'],
  ['PRESCRIPTION', 'Prescription'],
  ['IMAGING', 'Imaging report'],
  ['DISCHARGE_SUMMARY', 'Discharge summary'],
  ['OTHER', 'Other'],
]

const typeLabel = (t) => TYPES.find(([v]) => v === t)?.[1] || t

function UploadPanel({ onUploaded }) {
  const fileRef = useRef(null)
  const [form, setForm] = useState({
    title: '', docType: 'LAB_REPORT', reportDate: '', consent: false
  })
  const [fileName, setFileName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    const file = fileRef.current?.files?.[0]

    if (!file) {
      setError('Please choose a PDF, JPG or PNG file.')
      return
    }

    setBusy(true)
    setError('')
    setOk('')

    const fd = new FormData()
    fd.append('file', file)
    if (form.title) fd.append('title', form.title)
    fd.append('docType', form.docType)
    if (form.reportDate) fd.append('reportDate', form.reportDate)
    fd.append('consent', String(form.consent))

    try {
      const doc = await documentApi.upload(fd)

      if (doc.status === 'FAILED') {
        setError(doc.statusMessage || 'The document could not be processed.')
      } else {
        setOk(`"${doc.title}" processed successfully. ${doc.parameterCount} values found.`)
      }

      setForm({ title: '', docType: 'LAB_REPORT', reportDate: '', consent: false })
      setFileName('')
      if (fileRef.current) fileRef.current.value = ''
      onUploaded()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-sm">
      <div className="border-b border-slate-100 bg-gradient-to-r from-brand-50 via-white to-teal-50 px-5 py-5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-brand-600 p-3 text-white shadow-md shadow-brand-200">
            <UploadCloud className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-semibold text-slate-900">Upload medical document</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Add a report to extract and understand its information.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-5 p-5 sm:p-6">
        <ErrorBox message={error} />
        <SuccessBox message={ok} />

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="group flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-brand-200 bg-brand-50/40 px-4 py-8 text-center transition hover:border-brand-500 hover:bg-brand-50"
        >
          <div className="mb-3 rounded-2xl bg-white p-3 text-brand-600 shadow-sm transition group-hover:scale-105">
            {fileName ? <FileCheck2 className="h-7 w-7" /> : <UploadCloud className="h-7 w-7" />}
          </div>
          <span className="text-sm font-semibold text-slate-800">
            {fileName || 'Click here to select your medical report'}
          </span>
          <span className="mt-1 text-xs text-slate-500">
            PDF, JPG or PNG · Maximum file size 10 MB
          </span>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            className="hidden"
            aria-label="Document file"
            onChange={(e) => setFileName(e.target.files?.[0]?.name || '')}
          />
        </button>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="title" className="label">Document title</label>
            <input
              id="title"
              className="input"
              placeholder="e.g. Blood test report"
              maxLength={200}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div>
            <label htmlFor="docType" className="label">Document type</label>
            <select
              id="docType"
              className="input"
              value={form.docType}
              onChange={(e) => setForm({ ...form, docType: e.target.value })}
            >
              {TYPES.map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="reportDate" className="label">Report date</label>
            <input
              id="reportDate"
              type="date"
              className="input"
              value={form.reportDate}
              onChange={(e) => setForm({ ...form, reportDate: e.target.value })}
            />
          </div>
        </div>

        <label className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs text-slate-600">
          <input
            type="checkbox"
            className="mt-0.5 accent-brand-600"
            checked={form.consent}
            onChange={(e) => setForm({ ...form, consent: e.target.checked })}
          />
          <span>
            I consent to MediMind AI extracting and storing the information in
            this document for my own use.
          </span>
        </label>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            Upload only documents you are authorized to use.
          </p>
          <button
            type="submit"
            className="btn-primary flex items-center justify-center gap-2"
            disabled={busy || !form.consent}
          >
            <Sparkles className="h-4 w-4" />
            {busy ? 'Processing document...' : 'Upload and analyse'}
          </button>
        </div>
      </form>
    </section>
  )
}

function DocumentCard({ doc, onDownload, onRemove }) {
  const Icon = doc.docType === 'IMAGING' ? FileImage : FileText

  return (
    <article className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="rounded-xl bg-brand-50 p-3 text-brand-600">
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <Link
              to={`/app/records/${doc.id}`}
              className="block truncate text-sm font-semibold text-slate-800 hover:text-brand-700"
            >
              {doc.title}
            </Link>
            <p className="mt-1 text-xs text-slate-500">{typeLabel(doc.docType)}</p>
          </div>
        </div>
        <StatusBadge status={doc.status} />
      </div>

      {doc.status === 'FAILED' && (
        <p className="mt-3 rounded-lg bg-rose-50 p-2 text-xs text-rose-600">
          {doc.statusMessage}
        </p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
        <div>
          <p className="text-[11px] text-slate-400">Report date</p>
          <p className="mt-1 flex items-center gap-1 text-xs font-medium text-slate-700">
            <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
            {formatDate(doc.reportDate || doc.uploadedAt)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-slate-400">Extracted values</p>
          <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-slate-700">
            <Activity className="h-3.5 w-3.5 text-brand-500" />
            {doc.parameterCount}
            {doc.abnormalCount > 0 && (
              <span className="text-amber-600">· {doc.abnormalCount} outside range</span>
            )}
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
        <Link
          to={`/app/records/${doc.id}`}
          className="text-xs font-semibold text-brand-700 hover:underline"
        >
          View details →
        </Link>
        <div className="flex items-center gap-1">
          {doc.hasFile && (
            <button
              aria-label={`Download ${doc.title}`}
              title="Download document"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-brand-600"
              onClick={() => onDownload(doc)}
            >
              <Download className="h-4 w-4" />
            </button>
          )}
          <button
            aria-label={`Delete ${doc.title}`}
            title="Delete document"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
            onClick={() => onRemove(doc)}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  )
}

export default function Records() {
  const [filters, setFilters] = useState({ type: '', from: '', to: '' })
  const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v))

  const { data, loading, error, reload } = useAsync(
    () => documentApi.list(params),
    [filters.type, filters.from, filters.to]
  )

  const [actionError, setActionError] = useState('')

  const remove = async (d) => {
    if (!window.confirm(`Delete "${d.title}" and all values extracted from it? This cannot be undone.`)) return
    try {
      await documentApi.remove(d.id)
      reload()
    } catch (e) {
      setActionError(errorMessage(e))
    }
  }

  const download = async (d) => {
    try {
      await documentApi.download(d.id, d.originalFilename)
    } catch (e) {
      setActionError(errorMessage(e))
    }
  }

  const clearFilters = () => setFilters({ type: '', from: '', to: '' })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Medical records"
        subtitle="Your medical documents, organised in one place."
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-4">
          <div className="mb-2 flex items-center gap-2 text-brand-600">
            <FileText className="h-4 w-4" />
            <span className="text-xs font-medium">Total documents</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{loading ? '—' : data?.length ?? 0}</p>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-4">
          <div className="mb-2 flex items-center gap-2 text-emerald-600">
            <FileCheck2 className="h-4 w-4" />
            <span className="text-xs font-medium">Processed documents</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {loading ? '—' : data?.filter((d) => d.status === 'PROCESSED').length ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-4">
          <div className="mb-2 flex items-center gap-2 text-amber-600">
            <Activity className="h-4 w-4" />
            <span className="text-xs font-medium">Values outside range</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {loading ? '—' : data?.reduce((sum, d) => sum + (d.abnormalCount || 0), 0) ?? 0}
          </p>
        </div>
      </div>

      <UploadPanel onUploaded={reload} />

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Your documents</h2>
            <p className="mt-1 text-xs text-slate-500">
              Browse and manage your uploaded medical reports.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-xs font-medium text-brand-700">
            <Filter className="h-4 w-4" />
            Filter documents
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="f-type" className="label">Document type</label>
              <select
                id="f-type"
                className="input"
                value={filters.type}
                onChange={(e) => setFilters({ ...filters, type: e.target.value })}
              >
                <option value="">All types</option>
                {TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="f-from" className="label">From date</label>
              <input
                id="f-from"
                type="date"
                className="input"
                value={filters.from}
                onChange={(e) => setFilters({ ...filters, from: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="f-to" className="label">To date</label>
              <input
                id="f-to"
                type="date"
                className="input"
                value={filters.to}
                onChange={(e) => setFilters({ ...filters, to: e.target.value })}
              />
            </div>
          </div>

          {(filters.type || filters.from || filters.to) && (
            <button
              onClick={clearFilters}
              className="mt-3 text-xs font-semibold text-brand-700 hover:underline"
            >
              Clear all filters
            </button>
          )}
        </div>

        <ErrorBox message={actionError} />

        {loading ? <Spinner /> : error ? (
          <ErrorBox message={error} onRetry={reload} />
        ) : data.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <EmptyState icon={FileText} title="No documents found">
              Upload a report above, or adjust the filters.
            </EmptyState>
          </div>
        ) : (
          <>
            <p className="text-xs text-slate-500">
              Showing <span className="font-semibold text-slate-700">{data.length}</span> document(s)
            </p>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.map((d) => (
                <DocumentCard
                  key={d.id}
                  doc={d}
                  onDownload={download}
                  onRemove={remove}
                />
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  )
}
