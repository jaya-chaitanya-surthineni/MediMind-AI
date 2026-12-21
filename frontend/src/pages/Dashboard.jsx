import { Link } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, FileText, Activity, Sparkles } from 'lucide-react'
import { insightsApi } from '../api/client.js'
import { useAsync } from '../components/hooks.js'
import TrendChart from '../components/TrendChart.jsx'
import { Disclaimer, EmptyState, ErrorBox, formatDate, formatRange, formatValue, PageHeader, Spinner, StatusBadge } from '../components/ui.jsx'

function Stat({ icon: Icon, label, value, tone }) {
  return (
    <div className="card flex items-center gap-4 p-4">
      <div className={`rounded-xl p-2.5 ${tone}`}><Icon className="h-5 w-5" /></div>
      <div><p className="text-2xl font-semibold text-slate-900">{value}</p><p className="text-xs text-slate-500">{label}</p></div>
    </div>
  )
}

export default function Dashboard() {
  const { data, loading, error, reload } = useAsync(() => insightsApi.dashboard(), [])
  if (loading) return <Spinner />
  if (error) return <ErrorBox message={error} onRetry={reload} />

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" subtitle="An overview of your uploaded records." />
      <Disclaimer />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={FileText} label="Uploaded reports" value={data.totalDocuments} tone="bg-brand-50 text-brand-600" />
        <Stat icon={CheckCircle2} label="Processed reports" value={data.processedDocuments} tone="bg-emerald-50 text-emerald-600" />
        <Stat icon={Activity} label="Measured values" value={data.totalParameters} tone="bg-violet2-50 text-violet2-600" />
        <Stat icon={AlertTriangle} label="Latest values outside report range" value={data.abnormalCount} tone="bg-amber-50 text-amber-600" />
      </div>

      {data.totalDocuments === 0 ? (
        <EmptyState icon={FileText} title="No records yet">
          Upload your first report on the <Link to="/app/records" className="font-medium text-brand-600">Medical records</Link> page to see values, summaries and trends here.
        </EmptyState>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="card p-5">
              <h2 className="mb-1 font-semibold text-slate-900">Findings worth discussing with your doctor</h2>
              <p className="mb-3 text-xs text-slate-500">Latest values outside the reference range printed in your report. This is not a diagnosis.</p>
              {data.attention.length === 0 ? <p className="text-sm text-slate-500">All of your latest values are within their report ranges.</p> : (
                <ul className="divide-y divide-slate-100">
                  {data.attention.map((p) => (
                    <li key={p.id}>
                      <Link to={`/app/records/${p.documentId}?page=${p.page}`} className="flex items-center justify-between gap-3 py-2 hover:bg-slate-50">
                        <div><p className="text-sm font-medium text-slate-800">{p.name}</p><p className="text-xs text-slate-500">Range {formatRange(p)} · {formatDate(p.measuredOn)}</p></div>
                        <div className="flex items-center gap-2"><span className="text-sm font-semibold">{formatValue(p)}</span><StatusBadge status={p.status} /></div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card p-5">
              <h2 className="mb-3 font-semibold text-slate-900">Health parameter overview</h2>
              <div className="grid grid-cols-2 gap-3">
                {data.overview.map((p) => (
                  <div key={p.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="truncate text-xs text-slate-500">{p.name}</p>
                    <p className="text-lg font-semibold text-slate-900">{formatValue(p)}</p>
                    <StatusBadge status={p.status} />
                  </div>
                ))}
              </div>
            </section>
          </div>

          {data.trendPreview.length > 0 && (
            <section className="card p-5">
              <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold text-slate-900">Health trends</h2><Link to="/app/trends" className="text-sm font-medium text-brand-600">All trends</Link></div>
              <div className="grid gap-4 lg:grid-cols-3">
                {data.trendPreview.map((s) => (
                  <div key={s.normalizedName}><p className="mb-1 text-sm font-medium text-slate-700">{s.name} {s.unit && <span className="text-slate-400">({s.unit})</span>}</p><TrendChart series={s} height={170} /></div>
                ))}
              </div>
            </section>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="card p-5">
              <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold text-slate-900">Recent medical records</h2><Link to="/app/records" className="text-sm font-medium text-brand-600">View all</Link></div>
              <ul className="divide-y divide-slate-100">
                {data.recentDocuments.map((d) => (
                  <li key={d.id}><Link to={`/app/records/${d.id}`} className="flex items-center justify-between gap-3 py-2 hover:bg-slate-50">
                    <div className="min-w-0"><p className="truncate text-sm font-medium">{d.title}</p><p className="text-xs text-slate-500">{formatDate(d.reportDate || d.uploadedAt)} · {d.parameterCount} values</p></div>
                    <StatusBadge status={d.status} />
                  </Link></li>
                ))}
              </ul>
            </section>
            <section className="card p-5">
              <h2 className="mb-3 flex items-center gap-2 font-semibold text-slate-900"><Sparkles className="h-4 w-4 text-violet2-600" /> Recent summaries</h2>
              {data.recentSummaries.length === 0 ? <p className="text-sm text-slate-500">No summaries yet.</p> : (
                <ul className="space-y-3">
                  {data.recentSummaries.map((s) => (
                    <li key={s.documentId + s.createdAt}>
                      <Link to={`/app/records/${s.documentId}`} className="block rounded-xl border border-slate-100 p-3 hover:bg-slate-50">
                        <div className="mb-1 flex items-center justify-between gap-2"><p className="truncate text-sm font-medium">{s.title}</p>
                          {s.source === 'SIMULATED' && <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 ring-1 ring-amber-200">Simulated</span>}</div>
                        <p className="text-xs text-slate-600">{s.snippet}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  )
}
