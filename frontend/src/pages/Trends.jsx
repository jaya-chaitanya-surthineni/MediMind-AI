
import { useEffect, useState } from 'react'
import {
  ArrowDownRight, ArrowUpRight, LineChart as LineIcon, Minus,
  Activity, CalendarDays, TrendingUp, FlaskConical,
  Clock3, RefreshCw, Info
} from 'lucide-react'
import { insightsApi } from '../api/client.js'
import { useAsync } from '../components/hooks.js'
import TrendChart from '../components/TrendChart.jsx'
import {
  Disclaimer, EmptyState, ErrorBox, formatDate, formatRange,
  PageHeader, Spinner, StatusBadge
} from '../components/ui.jsx'

function MetricCard({ icon: Icon, label, value, description, color }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    purple: 'bg-violet-50 text-violet-600'
  }

  return (
    <div className="card p-4">
      <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${colors[color]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-sm font-semibold text-slate-700">{label}</p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  )
}

export default function Trends() {
  const options = useAsync(() => insightsApi.trendOptions(), [])
  const [name, setName] = useState('')
  const [range, setRange] = useState({ from: '', to: '' })

  useEffect(() => {
    if (!name && options.data?.length) {
      setName(options.data[0].normalizedName)
    }
  }, [options.data, name])

  const params = {
    name,
    ...(range.from && { from: range.from }),
    ...(range.to && { to: range.to })
  }

  const series = useAsync(
    () => (name ? insightsApi.trend(params) : Promise.resolve(null)),
    [name, range.from, range.to]
  )

  if (options.loading) return <Spinner />
  if (options.error) {
    return <ErrorBox message={options.error} onRetry={options.reload} />
  }

  const selected = options.data?.find(
    (o) => o.normalizedName === name
  )

  const trend = series.data
  const points = trend?.points || []
  const latest = points.length ? points[points.length - 1] : null
  const previous = points.length > 1 ? points[points.length - 2] : null

  const changeIcon =
    trend?.delta > 0 ? ArrowUpRight :
    trend?.delta < 0 ? ArrowDownRight : Minus

  const clearFilters = () => {
    setRange({ from: '', to: '' })
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <PageHeader
        title="Health trends"
        subtitle="Track how your test results change across your medical reports."
      />

      <Disclaimer />

      {options.data.length === 0 ? (
        <EmptyState
          icon={LineIcon}
          title="No measurements yet"
        >
          Upload lab reports to see how your values change over time.
        </EmptyState>
      ) : (
        <>
          {/* Selection and filters */}
          <section className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50 p-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900">
                  Explore your measurements
                </h2>
                <p className="text-xs text-slate-500">
                  Select a test and choose a date range.
                </p>
              </div>
            </div>

            <div className="grid gap-4 p-5 md:grid-cols-3">
              <div className="md:col-span-3">
                <label htmlFor="param" className="label">
                  Select health parameter
                </label>
                <select
                  id="param"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                >
                  {options.data.map((o) => (
                    <option
                      key={o.normalizedName}
                      value={o.normalizedName}
                    >
                      {o.name} ({o.count} reports)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="from" className="label">
                  From date
                </label>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="from"
                    type="date"
                    className="input pl-10"
                    value={range.from}
                    onChange={(e) =>
                      setRange({ ...range, from: e.target.value })
                    }
                    max={range.to || undefined}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="to" className="label">
                  To date
                </label>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="to"
                    type="date"
                    className="input pl-10"
                    value={range.to}
                    onChange={(e) =>
                      setRange({ ...range, to: e.target.value })
                    }
                    min={range.from || undefined}
                  />
                </div>
              </div>

              <div className="flex items-end">
                <button
                  className="btn-secondary w-full justify-center"
                  onClick={clearFilters}
                  disabled={!range.from && !range.to}
                >
                  <RefreshCw className="h-4 w-4" />
                  Clear dates
                </button>
              </div>
            </div>
          </section>

          {/* Selected parameter information */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Currently viewing
              </p>
              <h2 className="mt-1 text-xl font-bold text-slate-900">
                {trend?.name || selected?.name || 'Health parameter'}
                {trend?.unit && (
                  <span className="ml-2 text-sm font-normal text-slate-500">
                    ({trend.unit})
                  </span>
                )}
              </h2>
            </div>

            {trend && (
              <StatusBadge status={trend.latestStatus} />
            )}
          </div>

          {/* Loading and error */}
          {series.loading ? (
            <Spinner />
          ) : series.error ? (
            <ErrorBox message={series.error} onRetry={series.reload} />
          ) : trend && (
            <>
              {/* Metric cards */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                  icon={FlaskConical}
                  label="Latest result"
                  value={latest ? `${latest.value} ${latest.unit || ''}` : '—'}
                  description={latest ? formatDate(latest.date) : 'No result available'}
                  color="blue"
                />

                <MetricCard
                  icon={Clock3}
                  label="Previous result"
                  value={previous ? `${previous.value} ${previous.unit || ''}` : '—'}
                  description={previous ? formatDate(previous.date) : 'No previous result'}
                  color="purple"
                />

                <MetricCard
                  icon={TrendingUp}
                  label="Total measurements"
                  value={points.length}
                  description="Available in selected period"
                  color="green"
                />

                <MetricCard
                  icon={Activity}
                  label="Latest report status"
                  value={trend.latestStatus || 'UNKNOWN'}
                  description="Based on the latest report range"
                  color="amber"
                />
              </div>

              {/* Chart */}
              <section className="card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
                  <div>
                    <h2 className="font-semibold text-slate-900">
                      Measurement history
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Visual comparison across available reports
                    </p>
                  </div>
                  <div className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700">
                    <LineIcon className="h-4 w-4" />
                    Trend overview
                  </div>
                </div>

                <div className="p-4 sm:p-6">
                  <TrendChart series={trend} />

                  <div className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 p-3">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" />
                    <p className="text-xs leading-relaxed text-slate-600">
                      The shaded band represents the reference range printed
                      in the latest report ({formatRange(trend)}).
                      Reference ranges may differ between laboratories.
                    </p>
                  </div>

                  {!trend.unitsConsistent && (
                    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
                      Units differ between reports, so changes are not
                      calculated. Check the historical table below.
                    </div>
                  )}
                </div>
              </section>

              {/* Change comparison */}
              {trend.delta != null && (
                <section className="card p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <Activity className="h-5 w-5 text-brand-600" />
                    <h2 className="font-semibold text-slate-900">
                      Comparison with previous report
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-brand-600">
                      {(() => {
                        const Icon = changeIcon
                        return <Icon className="h-6 w-6" />
                      })()}
                    </div>

                    <div>
                      <p className="text-2xl font-bold text-slate-900">
                        {trend.delta > 0 ? '+' : ''}{trend.delta}
                        <span className="ml-1 text-sm font-medium text-slate-500">
                          {trend.unit}
                        </span>
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Change since the previous report
                        {trend.percentChange != null &&
                          ` (${trend.percentChange > 0 ? '+' : ''}${trend.percentChange}%)`}
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 text-xs leading-relaxed text-slate-500">
                    An increase or decrease alone does not indicate a disease.
                    Interpret changes in the context of your reports and
                    discuss concerns with your healthcare professional.
                  </p>
                </section>
              )}

              {/* History table */}
              <section className="card overflow-hidden">
                <div className="border-b border-slate-100 p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <CalendarDays className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="font-semibold text-slate-900">
                        Historical results
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Individual measurements from your uploaded reports
                      </p>
                    </div>
                  </div>
                </div>

                {points.length === 0 ? (
                  <p className="p-6 text-center text-sm text-slate-500">
                    No measurements available for this period.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] text-left text-sm">
                      <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-5 py-3 font-semibold">Date</th>
                          <th className="px-5 py-3 font-semibold">Result</th>
                          <th className="px-5 py-3 font-semibold">Reference range</th>
                          <th className="px-5 py-3 font-semibold">Status</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {[...points].reverse().map((p) => (
                          <tr
                            key={p.documentId + p.date}
                            className="transition hover:bg-slate-50"
                          >
                            <td className="px-5 py-4 font-medium text-slate-700">
                              {formatDate(p.date)}
                            </td>
                            <td className="px-5 py-4 font-semibold text-slate-900">
                              {p.value} {p.unit}
                            </td>
                            <td className="px-5 py-4 text-slate-600">
                              {formatRange(p)}
                            </td>
                            <td className="px-5 py-4">
                              <StatusBadge status={p.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </>
      )}
    </div>
  )
}
