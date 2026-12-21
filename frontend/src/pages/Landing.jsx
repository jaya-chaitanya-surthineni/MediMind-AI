import { Link } from 'react-router-dom'
import { Activity, BrainCircuit, FileSearch, LineChart, Lock, MessageSquare, ShieldCheck, UploadCloud } from 'lucide-react'
import { Logo } from '../components/Layout.jsx'
import { Disclaimer } from '../components/ui.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const FEATURES = [
  { icon: FileSearch, title: 'Reads your reports', text: 'PDF and image reports are read with text extraction and OCR; lab values, units and reference ranges are pulled out for you.' },
  { icon: BrainCircuit, title: 'Plain-language summaries', text: 'Technical terms explained simply, with every number and unit preserved and uncertainty called out.' },
  { icon: Activity, title: 'Flags what is out of range', text: 'Values are compared only with the reference ranges printed in your own report - never invented ones.' },
  { icon: LineChart, title: 'Trends over time', text: 'Compare the same test across reports with interactive charts and the report\'s reference band.' },
  { icon: MessageSquare, title: 'Ask your records', text: 'Chat about your uploaded reports. Answers cite the source document and page, and say when information is missing.' },
  { icon: ShieldCheck, title: 'Safety first', text: 'Educational information only. No diagnoses and no medication advice - always a nudge to talk to your clinician.' },
]
const STEPS = [
  { icon: UploadCloud, title: '1. Upload', text: 'Add a lab report, prescription or discharge summary (PDF, JPG, PNG).' },
  { icon: FileSearch, title: '2. Understand', text: 'Get extracted values, a simple summary and explanations of anything outside the reported range.' },
  { icon: MessageSquare, title: '3. Follow up', text: 'Track changes over time and prepare better questions for your next appointment.' },
]

export default function Landing() {
  const { user } = useAuth()
  return (
    <div>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Logo />
        <nav className="flex items-center gap-2 text-sm">
          <a href="#features" className="hidden px-3 py-2 text-slate-600 hover:text-slate-900 sm:block">Features</a>
          <a href="#how" className="hidden px-3 py-2 text-slate-600 hover:text-slate-900 sm:block">How it works</a>
          <a href="#privacy" className="hidden px-3 py-2 text-slate-600 hover:text-slate-900 sm:block">Privacy</a>
          {user ? <Link to="/app" className="btn-primary">Open dashboard</Link> : (
            <>
              <Link to="/login" className="btn-secondary">Log in</Link>
              <Link to="/register" className="btn-primary">Sign up</Link>
            </>
          )}
        </nav>
      </header>

      <section className="bg-gradient-to-b from-brand-50 via-white to-white">
        <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:py-24">
          <span className="rounded-full bg-violet2-50 px-3 py-1 text-xs font-medium text-violet2-600">Educational health-record assistant</span>
          <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">Understand your medical reports, <span className="bg-gradient-to-r from-brand-600 to-teal2-500 bg-clip-text text-transparent">in plain language</span></h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">Upload your records, see what is inside the range and what is not, follow changes over time, and ask questions answered from your own documents.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="btn-primary px-6 py-3">Get started free</Link>
            <Link to="/login" className="btn-secondary px-6 py-3">Try the demo account</Link>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-center text-2xl font-semibold text-slate-900">Everything in one calm workspace</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card p-5 transition hover:-translate-y-0.5">
              <div className="mb-3 inline-flex rounded-xl bg-brand-50 p-2 text-brand-600"><Icon className="h-5 w-5" /></div>
              <h3 className="font-semibold text-slate-900">{title}</h3>
              <p className="mt-1 text-sm text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="bg-white py-14">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-2xl font-semibold text-slate-900">How it works</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl bg-slate-50 p-5">
                <div className="mb-3 inline-flex rounded-xl bg-teal2-50 p-2 text-teal2-600"><Icon className="h-5 w-5" /></div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-slate-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="privacy" className="mx-auto max-w-6xl px-4 py-14">
        <div className="card grid gap-6 p-8 md:grid-cols-2">
          <div>
            <div className="mb-3 inline-flex rounded-xl bg-violet2-50 p-2 text-violet2-600"><Lock className="h-5 w-5" /></div>
            <h2 className="text-2xl font-semibold text-slate-900">Privacy and security by design</h2>
            <p className="mt-2 text-sm text-slate-600">Your records are yours. Every request is checked against your account, files are stored outside the web root, and you decide whether any text may ever be sent to an AI provider.</p>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {['BCrypt-hashed passwords and signed JWT sessions', 'Strict patient-level data isolation', 'Explicit consent for processing and for AI use', 'AI keys live only on the server - never in the browser', 'Audit log of access to your data you can review', 'Delete any document or your whole account at any time'].map((t) => (
              <li key={t} className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal2-600" />{t}</li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto max-w-4xl space-y-3 px-4 text-center">
          <Disclaimer />
          <p className="text-xs text-slate-500">MediMind AI is an open-source portfolio project. Demo data is entirely fictional.</p>
        </div>
      </footer>
    </div>
  )
}
