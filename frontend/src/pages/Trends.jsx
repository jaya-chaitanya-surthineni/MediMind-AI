import { useEffect, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, LineChart as LineIcon, Minus } from 'lucide-react'
import { insightsApi } from '../api/client.js'
import { useAsync } from '../components/hooks.js'
import TrendChart from '../components/TrendChart.jsx'
import { Disclaimer, EmptyState, ErrorBox, formatDate, formatRange, PageHeader, Spinner, StatusBadge } from '../components/ui.jsx'

export default function Trends() {
  const options = useAsync(() => insightsApi.trendOptions(), [])
  const [name, setName] = useState('')
  const [range, setRange] = useState({ from: '', to: '' })

  useEffect(() => { if (!name && options.data?.length) setName(options.data[0].normalizedName) }, [options.data, name])

  const params = { name, ...(range.from && { from: range.from }), ...(range.to && { to: range.to }) }
  const series = useAsync(() => (name ? insightsApi.trend(params) : Promise.resolve(null)), [name, range.from, range.to])

  if (options.loading) return <Spinner />
  if (options.error) return <ErrorBox message={options.error} onRetry={options.reload} />

  return (
    <div className="space-y-6">
      <PageHeader title="Health trends" subtitle="See how the same test changed between your reports." />
      <Disclaimer />
      {options.data.length === 0 ? (
        <EmptyState icon={LineIcon} title="No measurements yet">Upload lab reports to see how your values change over time.</EmptyState>
      ) : (
        <>
          <div className="card flex flex-wrap items-end gap-3 p-4">
            <div className="min-w-[220px] flex-1"><label htmlFor="param" className="label">Parameter</label>
              <select id="param" className="input" value={name} onChange={(e) => setName(e.target.value)}>
                {options.data.map((o) => <option key={o.normalizedName} value={o.normalizedName}>{o.name} ({o.count})</option>)}
              </select></div>
            <div><label htmlFor="from" className="label">From</label><input id="from" type="date" className="input" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></div>
            <div><label htmlFor="to" className="label">To</label><input id="to" type="date" className="input" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></div>
            {(range.from || range.to) && <button className="btn-secondary" onClick={() => setRange({ from: '', to: '' })}>Clear dates</button>}
          </div>

          {series.loading ? <Spinner /> : series.error ? <ErrorBox message={series.error} /> : series.data && (
            <>
              <section className="card p-5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold text-slate-900">{series.data.name} {series.data.unit && <span className="font-normal text-slate-500">({series.data.unit})</span>}</h2>
                  <StatusBadge status={series.data.latestStatus} />
                </div>
                <TrendChart series={series.data} />
                <p className="mt-2 text-xs text-slate-500">Shaded band = reference range printed in the latest report ({formatRange(series.data)}).</p>
                {!series.data.unitsConsistent && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Units differ between reports, so changes are not calculated. Check the table below.</p>}
                {series.data.delta != null && (
                  <p className="mt-3 flex items-center gap-2 text-sm text-slate-700">
                    {series.data.delta > 0 ? <ArrowUpRight className="h-4 w-4" /> : series.data.delta < 0 ? <ArrowDownRight className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
                    Since the previous report: {series.data.delta > 0 ? '+' : ''}{series.data.delta} {series.data.unit}
                    {series.data.percentChange != null && ` (${series.data.percentChange > 0 ? '+' : ''}${series.data.percentChange}%)`}.
                    <span className="text-xs text-slate-400">A change on its own does not indicate a disease.</span>
                  </p>
                )}
              </section>
              <section className="card overflow-x-auto p-5">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead className="text-xs uppercase text-slate-500"><tr><th className="py-2">Date</th><th>Value</th><th>Report range</th><th>Status</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {[...series.data.points].reverse().map((p) => (
                      <tr key={p.documentId + p.date}><td className="py-2">{formatDate(p.date)}</td><td className="font-medium">{p.value} {p.unit}</td><td className="text-slate-600">{formatRange(p)}</td><td><StatusBadge status={p.status} /></td></tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </>
          )}
        </>
      )}
    </div>
  )
}
