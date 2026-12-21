import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, FileText, Trash2, UploadCloud } from 'lucide-react'
import { documentApi, errorMessage } from '../api/client.js'
import { useAsync } from '../components/hooks.js'
import { EmptyState, ErrorBox, formatDate, PageHeader, Spinner, StatusBadge, SuccessBox } from '../components/ui.jsx'

const TYPES = [
  ['LAB_REPORT', 'Lab report'], ['PRESCRIPTION', 'Prescription'], ['IMAGING', 'Imaging report'],
  ['DISCHARGE_SUMMARY', 'Discharge summary'], ['OTHER', 'Other'],
]
const typeLabel = (t) => TYPES.find(([v]) => v === t)?.[1] || t

function UploadPanel({ onUploaded }) {
  const fileRef = useRef(null)
  const [form, setForm] = useState({ title: '', docType: 'LAB_REPORT', reportDate: '', consent: false })
  const [fileName, setFileName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    const file = fileRef.current?.files?.[0]
    if (!file) { setError('Please choose a PDF, JPG or PNG file.'); return }
    setBusy(true); setError(''); setOk('')
    const fd = new FormData()
    fd.append('file', file)
    if (form.title) fd.append('title', form.title)
    fd.append('docType', form.docType)
    if (form.reportDate) fd.append('reportDate', form.reportDate)
    fd.append('consent', String(form.consent))
    try {
      const doc = await documentApi.upload(fd)
      if (doc.status === 'FAILED') setError(doc.statusMessage || 'The document could not be processed.')
      else setOk(`"${doc.title}" processed: ${doc.parameterCount} values found.`)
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
    <form onSubmit={submit} className="card space-y-4 p-5">
      <h2 className="flex items-center gap-2 font-semibold text-slate-900"><UploadCloud className="h-4 w-4 text-brand-600" /> Upload a document</h2>
      <ErrorBox message={error} />
      <SuccessBox message={ok} />
      <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 hover:border-brand-500 hover:bg-brand-50/40">
        <UploadCloud className="mb-2 h-6 w-6" />
        <span>{fileName || 'Click to choose a PDF, JPG or PNG (max 10 MB)'}</span>
        <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" aria-label="Document file"
          onChange={(e) => setFileName(e.target.files?.[0]?.name || '')} />
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <div><label htmlFor="title" className="label">Title (optional)</label><input id="title" className="input" maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
        <div><label htmlFor="docType" className="label">Document type</label>
          <select id="docType" className="input" value={form.docType} onChange={(e) => setForm({ ...form, docType: e.target.value })}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        <div><label htmlFor="reportDate" className="label">Report date (optional)</label><input id="reportDate" type="date" className="input" value={form.reportDate} onChange={(e) => setForm({ ...form, reportDate: e.target.value })} /></div>
      </div>
      <label className="flex items-start gap-2 text-xs text-slate-600">
        <input type="checkbox" className="mt-0.5" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} />
        <span>I consent to MediMind AI extracting and storing the information in this document for my own use.</span>
      </label>
      <button className="btn-primary" disabled={busy || !form.consent}>{busy ? 'Processing... this can take a moment' : 'Upload and analyse'}</button>
    </form>
  )
}

export default function Records() {
  const [filters, setFilters] = useState({ type: '', from: '', to: '' })
  const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v))
  const { data, loading, error, reload } = useAsync(() => documentApi.list(params), [filters.type, filters.from, filters.to])
  const [actionError, setActionError] = useState('')

  const remove = async (d) => {
    if (!window.confirm(`Delete "${d.title}" and all values extracted from it? This cannot be undone.`)) return
    try { await documentApi.remove(d.id); reload() } catch (e) { setActionError(errorMessage(e)) }
  }
  const download = async (d) => {
    try { await documentApi.download(d.id, d.originalFilename) } catch (e) { setActionError(errorMessage(e)) }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Medical records" subtitle="Upload, filter and manage your documents." />
      <UploadPanel onUploaded={reload} />

      <section className="card p-5">
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <h2 className="mr-auto font-semibold text-slate-900">Your documents</h2>
          <div><label htmlFor="f-type" className="label">Type</label>
            <select id="f-type" className="input" value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })}><option value="">All types</option>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <div><label htmlFor="f-from" className="label">From</label><input id="f-from" type="date" className="input" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} /></div>
          <div><label htmlFor="f-to" className="label">To</label><input id="f-to" type="date" className="input" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} /></div>
          {(filters.type || filters.from || filters.to) && <button className="btn-secondary" onClick={() => setFilters({ type: '', from: '', to: '' })}>Clear</button>}
        </div>
        <ErrorBox message={actionError} />
        {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.length === 0 ? (
          <EmptyState icon={FileText} title="No documents found">Upload a report above, or adjust the filters.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-xs uppercase text-slate-500"><tr><th className="py-2">Document</th><th>Type</th><th>Date</th><th>Values</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.map((d) => (
                  <tr key={d.id} className="align-middle">
                    <td className="py-3 pr-3"><Link to={`/app/records/${d.id}`} className="font-medium text-brand-700 hover:underline">{d.title}</Link>
                      {d.status === 'FAILED' && <p className="text-xs text-rose-600">{d.statusMessage}</p>}</td>
                    <td className="pr-3 text-slate-600">{typeLabel(d.docType)}</td>
                    <td className="pr-3 text-slate-600">{formatDate(d.reportDate || d.uploadedAt)}</td>
                    <td className="pr-3 text-slate-600">{d.parameterCount}{d.abnormalCount > 0 && <span className="ml-1 text-amber-600">({d.abnormalCount} outside range)</span>}</td>
                    <td className="pr-3"><StatusBadge status={d.status} /></td>
                    <td className="text-right">
                      {d.hasFile && <button aria-label={`Download ${d.title}`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" onClick={() => download(d)}><Download className="h-4 w-4" /></button>}
                      <button aria-label={`Delete ${d.title}`} className="rounded-lg p-2 text-rose-500 hover:bg-rose-50" onClick={() => remove(d)}><Trash2 className="h-4 w-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
