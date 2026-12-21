import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import { Logo } from '../components/Layout.jsx'
import { Disclaimer, ErrorBox } from '../components/ui.jsx'

function Shell({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-violet2-50 p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center"><Link to="/"><Logo /></Link></div>
        <div className="card p-6">
          <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
          <p className="mb-5 mt-1 text-sm text-slate-500">{subtitle}</p>
          {children}
        </div>
        <p className="mt-4 text-center text-sm text-slate-500">{footer}</p>
        <Disclaimer className="mt-4" />
      </div>
    </div>
  )
}

export function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(email, password)
      navigate(location.state?.from || '/app', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell title="Welcome back" subtitle="Log in to your health record workspace."
      footer={<>New here? <Link className="font-medium text-brand-600" to="/register">Create an account</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorBox message={error} />
        <div><label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
        <div><label htmlFor="password" className="label">Password</label>
          <input id="password" type="password" required className="input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Signing in...' : 'Log in'}</button>
        <button type="button" className="btn-secondary w-full" onClick={() => { setEmail('demo@medimind.app'); setPassword('Demo@12345') }}>
          Fill demo account (fictional data)
        </button>
      </form>
    </Shell>
  )
}

export function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ fullName: '', email: '', password: '', consent: false, aiConsent: false })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await register(form)
      navigate('/app', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell title="Create your account" subtitle="Your records stay private to your account."
      footer={<>Already registered? <Link className="font-medium text-brand-600" to="/login">Log in</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorBox message={error} />
        <div><label htmlFor="fullName" className="label">Full name</label>
          <input id="fullName" required className="input" value={form.fullName} onChange={set('fullName')} /></div>
        <div><label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" required className="input" value={form.email} onChange={set('email')} autoComplete="email" /></div>
        <div><label htmlFor="password" className="label">Password</label>
          <input id="password" type="password" required minLength={8} className="input" value={form.password} onChange={set('password')} autoComplete="new-password" />
          <p className="mt-1 text-xs text-slate-500">At least 8 characters with a letter and a number.</p></div>
        <label className="flex items-start gap-2 text-xs text-slate-600">
          <input type="checkbox" className="mt-0.5" checked={form.consent} onChange={set('consent')} required />
          <span>I consent to MediMind AI storing and processing the medical documents I upload, and I understand this tool gives educational information, not medical advice.</span>
        </label>
        <label className="flex items-start gap-2 text-xs text-slate-600">
          <input type="checkbox" className="mt-0.5" checked={form.aiConsent} onChange={set('aiConsent')} />
          <span>Optional: allow document text to be sent to the OpenAI API for summaries and chat. If unchecked, only clearly labelled simulated responses are used. You can change this later in Settings.</span>
        </label>
        <button className="btn-primary w-full" disabled={busy || !form.consent}>{busy ? 'Creating account...' : 'Create account'}</button>
      </form>
    </Shell>
  )
}
