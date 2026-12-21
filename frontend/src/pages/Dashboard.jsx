
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Activity,
  Sparkles,
  ArrowUpRight
} from 'lucide-react'

import { insightsApi } from '../api/client.js'
import { useAsync } from '../components/hooks.js'
import TrendChart from '../components/TrendChart.jsx'

import {
  Disclaimer,
  EmptyState,
  ErrorBox,
  formatDate,
  formatRange,
  formatValue,
  PageHeader,
  Spinner,
  StatusBadge
} from '../components/ui.jsx'

function Stat({ icon: Icon, label, value, tone }) {
  return (
    <div className="card group relative overflow-hidden p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-center justify-between gap-3">
        <div className={`rounded-2xl p-3 ${tone}`}>
          <Icon className="h-6 w-6" />
        </div>
        <ArrowUpRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-brand-600" />
      </div>

      <div className="mt-4">
        <p className="text-3xl font-bold tracking-tight text-slate-900">
          {value}
        </p>
        <p className="mt-1 text-sm font-medium text-slate-500">
          {label}
        </p>
      </div>
    </div>
  )
}

function SectionHeading({ title, subtitle, icon: Icon }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      {Icon && (
        <div className="rounded-xl bg-brand-50 p-2 text-brand-600">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <div>
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {subtitle && (
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { data, loading, error, reload } = useAsync(
    () => insightsApi.dashboard(),
    []
  )

  if (loading) return <Spinner />
  if (error) return <ErrorBox message={error} onRetry={reload} />

  return (
    <div className="space-y-7">
      <PageHeader
        title="Dashboard"
        subtitle="Your health records, organized in one place."
      />

      <Disclaimer />

      {/* Statistics */}
      <section>
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-slate-700">
            Your overview
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            A quick snapshot of your uploaded medical information.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat
            icon={FileText}
            label="Uploaded reports"
            value={data.totalDocuments}
            tone="bg-blue-50 text-blue-600"
          />
          <Stat
            icon={CheckCircle2}
            label="Processed reports"
            value={data.processedDocuments}
            tone="bg-emerald-50 text-emerald-600"
          />
          <Stat
            icon={Activity}
            label="Measured values"
            value={data.totalParameters}
            tone="bg-violet-50 text-violet-600"
          />
          <Stat
            icon={AlertTriangle}
            label="Values outside report range"
            value={data.abnormalCount}
            tone="bg-amber-50 text-amber-600"
          />
        </div>
      </section>

      {data.totalDocuments === 0 ? (
        <EmptyState icon={FileText} title="No records yet">
          Upload your first report on the{' '}
          <Link
            to="/app/records"
            className="font-medium text-brand-600 hover:underline"
          >
            Medical records
          </Link>{' '}
          page to see values, summaries and trends here.
        </EmptyState>
      ) : (
        <>
          {/* Findings and parameter overview */}
          <div className="grid items-start gap-5 xl:grid-cols-2">
            <section className="card min-w-0 p-5">
              <SectionHeading
                icon={AlertTriangle}
                title="Findings worth discussing"
                subtitle="Latest values outside the reference range printed in your report. This is not a diagnosis."
              />

              {data.attention.length === 0 ? (
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
                  <div className="flex items-center gap-2 text-emerald-700">
                    <CheckCircle2 className="h-5 w-5" />
                    <p className="text-sm font-medium">
                      All latest values are within their report ranges.
                    </p>
                  </div>
                </div>
              ) : (
                <ul className="space-y-3">
                  {data.attention.map((p) => (
                    <li key={p.id}>
                      <Link
                        to={`/app/records/${p.documentId}?page=${p.page}`}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4 transition hover:border-amber-200 hover:bg-amber-50/40"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800">
                            {p.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Range {formatRange(p)} · {formatDate(p.measuredOn)}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {formatValue(p)}
                          </span>
                          <StatusBadge status={p.status} />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card min-w-0 p-5">
              <SectionHeading
                icon={Activity}
                title="Health parameter overview"
                subtitle="A quick look at your latest measured values."
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {data.overview.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 transition hover:border-brand-100 hover:bg-brand-50/30"
                  >
                    <p className="truncate text-xs font-medium text-slate-500">
                      {p.name}
                    </p>
                    <p className="my-2 text-xl font-bold tracking-tight text-slate-900">
                      {formatValue(p)}
                    </p>
                    <StatusBadge status={p.status} />
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Health trends */}
          {data.trendPreview.length > 0 && (
            <section className="card p-5">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <SectionHeading
                  icon={Activity}
                  title="Health trends"
                  subtitle="Explore how your recorded measurements change over time."
                />
                <Link
                  to="/app/trends"
                  className="flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
                >
                  View all <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="grid gap-5 lg:grid-cols-3">
                {data.trendPreview.map((s) => (
                  <div
                    key={s.normalizedName}
                    className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/50 p-3"
                  >
                    <p className="mb-2 text-sm font-semibold text-slate-700">
                      {s.name}{' '}
                      {s.unit && (
                        <span className="font-normal text-slate-400">
                          ({s.unit})
                        </span>
                      )}
                    </p>
                    <TrendChart series={s} height={170} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Recent activity */}
          <div className="grid items-start gap-5 xl:grid-cols-2">
            <section className="card min-w-0 p-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="font-semibold text-slate-900">
                  Recent medical records
                </h2>
                <Link
                  to="/app/records"
                  className="text-sm font-semibold text-brand-600 hover:underline"
                >
                  View all
                </Link>
              </div>

              <ul className="space-y-2">
                {data.recentDocuments.map((d) => (
                  <li key={d.id}>
                    <Link
                      to={`/app/records/${d.id}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-transparent bg-slate-50/70 p-3 transition hover:border-brand-100 hover:bg-brand-50/40"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {d.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatDate(d.reportDate || d.uploadedAt)} ·{' '}
                          {d.parameterCount} values
                        </p>
                      </div>
                      <StatusBadge status={d.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <section className="card min-w-0 p-5">
              <SectionHeading
                icon={Sparkles}
                title="Recent AI summaries"
                subtitle="Plain-language summaries of your uploaded reports."
              />

              {data.recentSummaries.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  No summaries yet.
                </p>
              ) : (
                <ul className="space-y-3">
                  {data.recentSummaries.map((s) => (
                    <li key={s.documentId + s.createdAt}>
                      <Link
                        to={`/app/records/${s.documentId}`}
                        className="block rounded-xl border border-slate-100 p-4 transition hover:border-brand-100 hover:bg-brand-50/30"
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-slate-800">
                            {s.title}
                          </p>
                          {s.source === 'SIMULATED' && (
                            <span className="shrink-0 rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-200">
                              Simulated
                            </span>
                          )}
                        </div>
                        <p className="text-xs leading-relaxed text-slate-600">
                          {s.snippet}
                        </p>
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
