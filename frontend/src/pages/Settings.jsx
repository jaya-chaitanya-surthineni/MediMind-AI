import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { accountApi, errorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useAsync } from '../components/hooks.js'
import { ErrorBox, formatDate, PageHeader, Spinner, SuccessBox } from '../components/ui.jsx'

function useAction() {
  const [state, setState] = useState({ busy: false, error: '', ok: '' })
  const run = async (fn, okMessage) => {
    setState({ busy: true, error: '', ok: '' })
    try { await fn(); setState({ busy: false, error: '', ok: okMessage }) } catch (e) { setState({ busy: false, error: errorMessage(e), ok: '' }) }
  }
  return [state, run]
}

export default function SettingsPage() {
  const { user, setUser, logout } = useAuth()
  const navigate = useNavigate()
  const audit = useAsync(() => accountApi.audit(), [])

  const [name, setName] = useState(user.fullName)
  const [nameState, runName] = useAction()
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' })
  const [pwState, runPw] = useAction()
  const [privState, runPriv] = useAction()
  const [delPw, setDelPw] = useState('')
  const [delState, runDel] = useAction()
  const [confirmDelete, setConfirmDelete] = useState(false)

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Account, privacy and data controls." />

      <section className="card space-y-3 p-5">
        <h2 className="font-semibold text-slate-900">Account</h2>
        <p className="text-sm text-slate-500">Signed in as {user.email}</p>
        <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); runName(async () => setUser(await accountApi.update({ fullName: name })), 'Name updated.') }}>
          <div className="min-w-[220px] flex-1"><label htmlFor="name" className="label">Full name</label><input id="name" required maxLength={120} className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <button className="btn-primary" disabled={nameState.busy}>Save name</button>
        </form>
        <ErrorBox message={nameState.error} /><SuccessBox message={nameState.ok} />
        <form className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3 sm:items-end" onSubmit={(e) => { e.preventDefault(); runPw(async () => { await accountApi.password(pw); setPw({ currentPassword: '', newPassword: '' }) }, 'Password changed.') }}>
          <div><label htmlFor="cur" className="label">Current password</label><input id="cur" type="password" required className="input" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></div>
          <div><label htmlFor="new" className="label">New password</label><input id="new" type="password" required minLength={8} className="input" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></div>
          <button className="btn-secondary" disabled={pwState.busy}>Change password</button>
        </form>
        <ErrorBox message={pwState.error} /><SuccessBox message={pwState.ok} />
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="font-semibold text-slate-900">Privacy</h2>
        <p className="text-xs text-slate-500">You consented to storage and processing of your uploaded documents on {formatDate(user.consentAcceptedAt)}.</p>
        <label className="flex items-start gap-3 text-sm text-slate-700">
          <input type="checkbox" className="mt-1" checked={user.aiProcessingConsent} disabled={privState.busy}
            onChange={(e) => runPriv(async () => setUser(await accountApi.privacy({ aiProcessingConsent: e.target.checked })), 'Privacy setting saved.')} />
          <span><strong>Allow document text to be sent to the OpenAI API</strong> for summaries and chat answers. When off, only clearly labelled simulated responses are produced and nothing leaves this server.</span>
        </label>
        <ErrorBox message={privState.error} /><SuccessBox message={privState.ok} />
      </section>

      <section className="card p-5">
        <h2 className="mb-1 font-semibold text-slate-900">Activity log</h2>
        <p className="mb-3 text-xs text-slate-500">Recent actions on your account. Entries never contain document contents.</p>
        {audit.loading ? <Spinner /> : audit.error ? <ErrorBox message={audit.error} onRetry={audit.reload} /> : audit.data.length === 0 ? <p className="text-sm text-slate-500">No activity yet.</p> : (
          <ul className="divide-y divide-slate-100 text-sm">
            {audit.data.slice(0, 15).map((a, i) => (
              <li key={i} className="flex justify-between gap-3 py-1.5"><span className="font-medium text-slate-700">{a.action.replaceAll('_', ' ').toLowerCase()}</span><span className="text-xs text-slate-500">{new Date(a.createdAt).toLocaleString()}</span></li>
            ))}
          </ul>
        )}
      </section>

      <section className="card space-y-3 border-rose-200 p-5">
        <h2 className="font-semibold text-rose-700">Delete account</h2>
        <p className="text-sm text-slate-600">Permanently deletes your account, documents, extracted values, summaries, chats and activity log. This cannot be undone.</p>
        {!confirmDelete ? <button className="btn-secondary border-rose-300 text-rose-700" onClick={() => setConfirmDelete(true)}>Delete my account...</button> : (
          <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); runDel(async () => { await accountApi.remove(delPw); logout(); navigate('/') }, '') }}>
            <div className="min-w-[220px] flex-1"><label htmlFor="delpw" className="label">Confirm with your password</label><input id="delpw" type="password" required className="input" value={delPw} onChange={(e) => setDelPw(e.target.value)} /></div>
            <button className="btn-danger" disabled={delState.busy}>Permanently delete</button>
            <button type="button" className="btn-secondary" onClick={() => { setConfirmDelete(false); setDelPw('') }}>Cancel</button>
          </form>
        )}
        <ErrorBox message={delState.error} />
      </section>
    </div>
  )
}
