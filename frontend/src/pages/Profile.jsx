
import { useEffect, useState } from 'react'
import {
  UserRound,
  HeartPulse,
  Pill,
  ShieldCheck,
  Phone,
  Save,
  AlertCircle,
  CheckCircle2
} from 'lucide-react'

import { errorMessage, profileApi } from '../api/client.js'
import { useAsync } from '../components/hooks.js'
import {
  ErrorBox,
  PageHeader,
  Spinner,
  SuccessBox
} from '../components/ui.jsx'

const EMPTY = {
  dateOfBirth: '',
  sex: '',
  medicalHistory: '',
  medications: '',
  allergies: '',
  emergencyContactName: '',
  emergencyContactPhone: ''
}

function SectionTitle({ icon: Icon, title, description }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <div className="rounded-xl bg-brand-50 p-2.5 text-brand-600">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <h2 className="font-semibold text-slate-900">{title}</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          {description}
        </p>
      </div>
    </div>
  )
}

export default function Profile() {
  const { data, loading, error, reload } = useAsync(
    () => profileApi.get(),
    []
  )

  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (data) {
      setForm({
        ...EMPTY,
        ...Object.fromEntries(
          Object.entries(data).map(([k, v]) => [k, v ?? ''])
        )
      })
    }
  }, [data])

  const set = (key) => (e) => {
    setSaved(false)
    setSaveError('')
    setForm((previous) => ({
      ...previous,
      [key]: e.target.value
    }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setSaveError('')
    setSaved(false)

    try {
      await profileApi.update({
        ...form,
        dateOfBirth: form.dateOfBirth || null
      })
      setSaved(true)
    } catch (err) {
      setSaveError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Spinner />
  if (error) return <ErrorBox message={error} onRetry={reload} />

  return (
    <form onSubmit={submit} className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Patient profile"
        subtitle="Manage your personal health information and emergency contact details."
      />

      {/* Privacy notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
        <div className="rounded-xl bg-white p-2 text-blue-600 shadow-sm">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-semibold text-blue-900">
            Your information stays private
          </p>
          <p className="mt-1 text-xs leading-relaxed text-blue-700">
            Information entered here is stored as profile information and is
            not sent to an AI provider.
          </p>
        </div>
      </div>

      {/* Basic information */}
      <section className="card p-5 sm:p-6">
        <SectionTitle
          icon={UserRound}
          title="Basic information"
          description="Your basic personal details."
        />

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="dob" className="label">
              Date of birth
            </label>
            <input
              id="dob"
              type="date"
              className="input"
              value={form.dateOfBirth}
              onChange={set('dateOfBirth')}
            />
          </div>

          <div>
            <label htmlFor="sex" className="label">
              Sex
            </label>
            <select
              id="sex"
              className="input"
              value={form.sex}
              onChange={set('sex')}
            >
              <option value="">Prefer not to say</option>
              <option>Female</option>
              <option>Male</option>
              <option>Intersex</option>
              <option>Other</option>
            </select>
          </div>
        </div>
      </section>

      {/* Medical information */}
      <section className="card p-5 sm:p-6">
        <SectionTitle
          icon={HeartPulse}
          title="Medical information"
          description="Details you choose to enter to keep your health profile organized."
        />

        <div className="space-y-5">
          <div>
            <label htmlFor="hist" className="label">
              Medical history
            </label>
            <textarea
              id="hist"
              rows={4}
              maxLength={4000}
              className="input resize-y"
              placeholder="Enter relevant medical history..."
              value={form.medicalHistory}
              onChange={set('medicalHistory')}
            />
            <p className="mt-1 text-right text-xs text-slate-400">
              {form.medicalHistory.length}/4000
            </p>
          </div>

          <div>
            <label htmlFor="meds" className="label">
              Current medications
            </label>
            <textarea
              id="meds"
              rows={3}
              maxLength={4000}
              className="input resize-y"
              placeholder="Enter medications you currently take..."
              value={form.medications}
              onChange={set('medications')}
            />
            <p className="mt-1 text-xs text-slate-400">
              Entered by you, not automatically verified.
            </p>
          </div>

          <div>
            <label htmlFor="allergies" className="label">
              Allergies
            </label>
            <textarea
              id="allergies"
              rows={3}
              maxLength={2000}
              className="input resize-y"
              placeholder="List any allergies you want to record..."
              value={form.allergies}
              onChange={set('allergies')}
            />
            <p className="mt-1 text-right text-xs text-slate-400">
              {form.allergies.length}/2000
            </p>
          </div>
        </div>
      </section>

      {/* Emergency contact */}
      <section className="card p-5 sm:p-6">
        <SectionTitle
          icon={Phone}
          title="Emergency contact"
          description="Someone who can be contacted in an emergency."
        />

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="ecn" className="label">
              Contact name
            </label>
            <input
              id="ecn"
              type="text"
              className="input"
              maxLength={120}
              placeholder="Enter contact name"
              value={form.emergencyContactName}
              onChange={set('emergencyContactName')}
            />
          </div>

          <div>
            <label htmlFor="ecp" className="label">
              Contact phone
            </label>
            <input
              id="ecp"
              type="tel"
              className="input"
              maxLength={40}
              placeholder="Enter phone number"
              value={form.emergencyContactPhone}
              onChange={set('emergencyContactPhone')}
            />
          </div>
        </div>
      </section>

      {/* Save area */}
      <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-violet-50 p-2 text-violet-600">
            <Pill className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-800">
              Keep your profile up to date
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Save your changes when you're finished.
            </p>
          </div>
        </div>

        <button
          type="submit"
          className="btn-primary inline-flex items-center justify-center gap-2"
          disabled={saving}
        >
          {saving ? (
            <Spinner />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saving ? 'Saving...' : 'Save profile'}
        </button>
      </div>

      {saveError && <ErrorBox message={saveError} />}

      {saved && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="h-5 w-5" />
          Profile saved successfully!
        </div>
      )}
    </form>
  )
}
