
import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft, RefreshCw, FileText, Activity, AlertTriangle,
  CheckCircle2, HelpCircle, Sparkles, BookOpen, ShieldCheck,
  FileSearch, HeartPulse
} from 'lucide-react'
import { documentApi, errorMessage } from '../api/client.js'
import { useAsync } from '../components/hooks.js'
import {
  Disclaimer, ErrorBox, formatDate, formatRange, formatValue,
  PageHeader, SimulatedBanner, Spinner, StatusBadge
} from '../components/ui.jsx'

function StatCard({ icon: Icon, label, value, description, color }) {
  const styles = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    slate: 'bg-slate-100 text-slate-600'
  }

  return (
    <div className="card p-4">
      <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${styles[color]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-sm font-semibold text-slate-700">{label}</p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  )
}

function SectionHeading({ icon: Icon, title, subtitle, color = 'blue' }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    slate: 'bg-slate-100 text-slate-600'
  }

  return (
    <div className="mb-5 flex items-start gap-3">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${colors[color]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {subtitle && <p className="mt-1 text-xs leading-relaxed text-slate-500">{subtitle}</p>}
      </div>
    </div>
  )
}

function ValueTable({ rows, empty }) {
  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center">
        <CheckCircle2 className="mx-auto mb-2 h-7 w-7 text-emerald-500" />
        <p className="text-sm text-slate-500">{empty}</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table className="w-full min-w-[620px] text-left text-sm">
        <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-4 py-3 font-semibold">Test</th>
            <th className="px-4 py-3 font-semibold">Result</th>
            <th className="px-4 py-3 font-semibold">Report range</th>
            <th className="px-4 py-3 font-semibold">Status</th>
            <th className="px-4 py-3 font-semibold">Source</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((p) => (
            <tr key={p.id} className="transition hover:bg-slate-50">
              <td className="px-4 py-3 font-semibold text-slate-800">{p.name}</td>
              <td className="px-4 py-3 font-semibold text-slate-900">{formatValue(p)}</td>
              <td className="px-4 py-3 text-slate-600">{formatRange(p)}</td>
              <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
              <td className="px-4 py-3">
                <a
                  href={`#page-${p.page}`}
                  className="font-medium text-brand-600 hover:underline"
                  title={p.sourceLine}
                >
                  Page {p.page}
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function ReportDetail() {
  const { id } = useParams()
  const [search] = useSearchParams()
  const focusPage = Number(search.get('page')) || null

  const { data, loading, error, reload } = useAsync(
    () => documentApi.analysis(id),
    [id]
  )

  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    if (data && focusPage) {
      document.getElementById(`page-${focusPage}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      })
    }
  }, [data, focusPage])

  if (loading) return <Spinner />
  if (error) return <ErrorBox message={error} onRetry={reload} />
  if (!data) return null

  const {
    document: doc,
    summary,
    parameters = [],
    pages = []
  } = data

  const abnormal = parameters.filter(
    (p) => p.status === 'HIGH' || p.status === 'LOW'
  )
  const inRange = parameters.filter((p) => p.status === 'NORMAL')
  const unclassified = parameters.filter((p) => p.status === 'UNKNOWN')

  const regenerate = async () => {
    setBusy(true)
    setActionError('')

    try {
      await documentApi.regenerate(id)
      await reload()
    } catch (e) {
      setActionError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">

      {/* Navigation */}
      <Link
        to="/app/records"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to medical records
      </Link>

      {/* Report header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-blue-950 to-brand-900 p-6 text-white shadow-lg sm:p-8">
        <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/5" />
        <div className="absolute -bottom-20 right-24 h-48 w-48 rounded-full bg-blue-400/10" />

        <div className="relative">
          <div className="mb-4 flex items-center gap-2 text-sm text-blue-200">
            <FileText className="h-4 w-4" />
            Medical report overview
          </div>

          <h1 className="max-w-2xl break-words text-2xl font-bold tracking-tight sm:text-3xl">
            {doc.title}
          </h1>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-blue-100">
            <span className="flex items-center gap-2">
              <Activity className="h-4 w-4" />
              {doc.parameterCount} values
            </span>
            <span className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              {doc.pageCount ?? 0} pages
            </span>
            <span>{formatDate(doc.reportDate || doc.uploadedAt)}</span>
          </div>

          <div className="mt-5">
            <StatusBadge status={doc.status} />
          </div>
        </div>
      </div>

      <Disclaimer />

      {doc.status === 'FAILED' && (
        <ErrorBox message={doc.statusMessage || 'This document could not be processed.'} />
      )}

      {/* Report statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={FileText}
          label="Total values"
          value={parameters.length}
          description="Extracted from your report"
          color="blue"
        />
        <StatCard
          icon={CheckCircle2}
          label="Within range"
          value={inRange.length}
          description="Within the printed reference ranges"
          color="green"
        />
        <StatCard
          icon={AlertTriangle}
          label="Outside range"
          value={abnormal.length}
          description="High or low compared with report ranges"
          color="amber"
        />
        <StatCard
          icon={HelpCircle}
          label="Unclassified"
          value={unclassified.length}
          description="No recognized reference range"
          color="slate"
        />
      </div>

      {/* AI Summary */}
      <section className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-semibold text-slate-900">AI-powered report summary</h2>
              <p className="text-xs text-slate-500">Your report explained in simple language</p>
            </div>
          </div>

          {doc.status === 'PROCESSED' && (
            <button
              className="btn-secondary"
              onClick={regenerate}
              disabled={busy}
            >
              <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />
              {busy ? 'Working...' : 'Regenerate'}
            </button>
          )}
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <ErrorBox message={actionError} />

          {!summary ? (
            <div className="py-6 text-center">
              <Sparkles className="mx-auto mb-3 h-8 w-8 text-slate-300" />
              <p className="text-sm text-slate-500">
                No summary has been generated yet.
              </p>
            </div>
          ) : (
            <>
              {summary.simulated && (
                <SimulatedBanner reason={summary.fallbackReason} />
              )}

              <p className="whitespace-pre-line text-sm leading-7 text-slate-700">
                {summary.summary}
              </p>

              {!summary.simulated && (
                <div className="flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-400">
                  <Sparkles className="h-4 w-4" />
                  Generated by AI ({summary.model}). AI can make mistakes.
                  Check against your original report.
                </div>
              )}

              {summary.terms?.length > 0 && (
                <div>
                  <div className="mb-3 flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-brand-600" />
                    <h3 className="text-sm font-semibold text-slate-900">
                      Medical terms explained
                    </h3>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {summary.terms.map((t) => (
                      <div
                        key={t.term}
                        className="rounded-xl border border-slate-100 bg-slate-50 p-4 transition hover:border-blue-200"
                      >
                        <dt className="mb-1 text-sm font-semibold text-slate-800">
                          {t.term}
                        </dt>
                        <dd className="text-xs leading-relaxed text-slate-600">
                          {t.meaning}
                        </dd>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <ShieldCheck className="h-4 w-4 text-brand-600" />
                  Uncertainty and limitations
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  {summary.uncertainty}
                </p>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Abnormal values */}
      <section className="card p-5 sm:p-6">
        <SectionHeading
          icon={AlertTriangle}
          title="Values outside the reference range"
          subtitle="These values are marked high or low compared with the ranges printed in your report."
          color="amber"
        />

        <ValueTable
          rows={abnormal}
          empty="No values outside the reported reference ranges were found."
        />

        {summary?.abnormalExplanations?.length > 0 && (
          <div className="mt-6">
            <h3 className="mb-3 text-sm font-semibold text-slate-800">
              Understanding these results
            </h3>

            <div className="space-y-3">
              {summary.abnormalExplanations.map((e) => (
                <div
                  key={e.name}
                  className="rounded-xl border border-amber-200 bg-amber-50/50 p-4"
                >
                  <p className="mb-1 text-sm font-semibold text-slate-800">
                    {e.name}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-700">
                    {e.explanation}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Normal values */}
      <section className="card p-5 sm:p-6">
        <SectionHeading
          icon={CheckCircle2}
          title="Values within the reference range"
          subtitle="These results fall within the reference ranges printed in your report."
          color="green"
        />

        <ValueTable
          rows={inRange}
          empty="No values within the reported reference ranges were found."
        />

        {unclassified.length > 0 && (
          <div className="mt-7">
            <SectionHeading
              icon={HelpCircle}
              title="Values without a reference range"
              subtitle="The report did not provide a recognizable reference range for these values."
              color="slate"
            />

            <ValueTable
              rows={unclassified}
              empty="No unclassified values."
            />
          </div>
        )}
      </section>

      {/* Original extracted text */}
      <section className="card p-5 sm:p-6">
        <SectionHeading
          icon={FileSearch}
          title="Original extracted report text"
          subtitle="Review the text extracted from your uploaded document and verify the source of individual values."
          color="blue"
        />

        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
          <FileText className="h-4 w-4 text-brand-600" />
          Extraction method:
          <span className="font-semibold text-slate-700">
            {data.extractionMethod || 'n/a'}
          </span>
        </div>

        {pages.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No text was extracted.
          </p>
        ) : (
          <div className="space-y-3">
            {pages.map((text, i) => (
              <div
                key={i}
                id={`page-${i + 1}`}
                className={`scroll-mt-24 overflow-hidden rounded-xl border transition ${
                  focusPage === i + 1
                    ? 'border-brand-500 bg-brand-50/50 ring-2 ring-brand-100'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
                  <span className="text-xs font-semibold text-slate-700">
                    Page {i + 1}
                  </span>
                  {focusPage === i + 1 && (
                    <span className="text-xs font-medium text-brand-600">
                      Referenced source
                    </span>
                  )}
                </div>

                <pre className="overflow-x-auto whitespace-pre-wrap break-words p-4 font-mono text-xs leading-6 text-slate-700">
                  {text}
                </pre>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Footer reminder */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
        <HeartPulse className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
        <p className="text-xs leading-relaxed text-slate-600">
          MediMind AI helps you understand the information in your medical
          reports. It does not diagnose medical conditions or replace a
          healthcare professional. Discuss concerning results with your
          clinician.
        </p>
      </div>

    </div>
  )
}
