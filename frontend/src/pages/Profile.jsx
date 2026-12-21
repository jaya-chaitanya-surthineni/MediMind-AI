import { useEffect, useState } from 'react'
import { errorMessage, profileApi } from '../api/client.js'
import { useAsync } from '../components/hooks.js'
import { ErrorBox, PageHeader, Spinner, SuccessBox } from '../components/ui.jsx'

const EMPTY = { dateOfBirth: '', sex: '', medicalHistory: '', medications: '', allergies: '', emergencyContactName: '', emergencyContactPhone: '' }

export default function Profile() {
  const { data, loading, error, reload } = useAsync(() => profileApi.get(), [])
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => { if (data) setForm({ ...EMPTY, ...Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v ?? ''])) }) }, [data])
  const set = (k) => (e) => { setSaved(false); setForm({ ...form, [k]: e.target.value }) }

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true); setSaveError(''); setSaved(false)
    try {
      await profileApi.update({ ...form, dateOfBirth: form.dateOfBirth || null })
      setSaved(true)
    } catch (err) { setSaveError(errorMessage(err)) } finally { setSaving(false) }
  }

  if (loading) return <Spinner />
  if (error) return <ErrorBox message={error} onRetry={reload} />

  return (
    <form onSubmit={submit} className="space-y-6">
      <PageHeader title="Patient profile" subtitle="Information you enter yourself. It is never sent to an AI provider." />
      <section className="card grid gap-4 p-5 sm:grid-cols-2">
        <h2 className="font-semibold text-slate-900 sm:col-span-2">Basic information</h2>
        <div><label htmlFor="dob" className="label">Date of birth</label><input id="dob" type="date" className="input" value={form.dateOfBirth} onChange={set('dateOfBirth')} /></div>
        <div><label htmlFor="sex" className="label">Sex</label>
          <select id="sex" className="input" value={form.sex} onChange={set('sex')}><option value="">Prefer not to say</option><option>Female</option><option>Male</option><option>Intersex</option><option>Other</option></select></div>
      </section>
      <section className="card space-y-4 p-5">
        <h2 className="font-semibold text-slate-900">Medical details</h2>
        <div><label htmlFor="hist" className="label">Medical history</label><textarea id="hist" rows={3} maxLength={4000} className="input" value={form.medicalHistory} onChange={set('medicalHistory')} /></div>
        <div><label htmlFor="meds" className="label">Current medications (entered by you)</label><textarea id="meds" rows={3} maxLength={4000} className="input" value={form.medications} onChange={set('medications')} /></div>
        <div><label htmlFor="allergies" className="label">Allergies</label><textarea id="allergies" rows={2} maxLength={2000} className="input" value={form.allergies} onChange={set('allergies')} /></div>
      </section>
      <section className="card grid gap-4 p-5 sm:grid-cols-2">
        <h2 className="font-semibold text-slate-900 sm:col-span-2">Emergency contact</h2>
        <div><label htmlFor="ecn" className="label">Name</label><input id="ecn" className="input" maxLength={120} value={form.emergencyContactName} onChange={set('emergencyContactName')} /></div>
        <div><label htmlFor="ecp" className="label">Phone</label><input id="ecp" className="input" maxLength={40} value={form.emergencyContactPhone} onChange={set('emergencyContactPhone')} /></div>
      </section>
      <ErrorBox message={saveError} />
      <SuccessBox message={saved ? 'Profile saved.' : ''} />
      <button className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save profile'}</button>
    </form>
  )
}
