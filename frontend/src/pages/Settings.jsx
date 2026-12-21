
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  UserRound,
  LockKeyhole,
  ShieldCheck,
  Activity,
  Trash2,
  Save,
  KeyRound,
  Clock3,
  AlertTriangle,
  CheckCircle2,
  Mail
} from 'lucide-react'

import { accountApi, errorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useAsync } from '../components/hooks.js'
import {
  ErrorBox,
  formatDate,
  PageHeader,
  Spinner,
  SuccessBox
} from '../components/ui.jsx'

function useAction() {
  const [state, setState] = useState({
    busy: false,
    error: '',
    ok: ''
  })

  const run = async (fn, okMessage) => {
    setState({ busy: true, error: '', ok: '' })

    try {
      await fn()
      setState({ busy: false, error: '', ok: okMessage })
    } catch (e) {
      setState({
        busy: false,
        error: errorMessage(e),
        ok: ''
      })
    }
  }

  return [state, run]
}

function SectionHeading({ icon: Icon, title, description }) {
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

export default function SettingsPage() {
  const { user, setUser, logout } = useAuth()
  const navigate = useNavigate()
  const audit = useAsync(() => accountApi.audit(), [])

  const [name, setName] = useState(user.fullName)
  const [nameState, runName] = useAction()

  const [pw, setPw] = useState({
    currentPassword: '',
    newPassword: ''
  })
  const [pwState, runPw] = useAction()

  const [privState, runPriv] = useAction()

  const [delPw, setDelPw] = useState('')
  const [delState, runDel] = useAction()
  const [confirmDelete, setConfirmDelete] = useState(false)

  const saveName = (e) => {
    e.preventDefault()
    runName(
      async () => setUser(await accountApi.update({ fullName: name })),
      'Name updated successfully.'
    )
  }

  const changePassword = (e) => {
    e.preventDefault()

    runPw(async () => {
      await accountApi.password(pw)
      setPw({
        currentPassword: '',
        newPassword: ''
      })
    }, 'Password changed successfully.')
  }

  const changePrivacy = (enabled) => {
    runPriv(
      async () => setUser(
        await accountApi.privacy({ aiProcessingConsent: enabled })
      ),
      'Privacy setting saved.'
    )
  }

  const deleteAccount = (e) => {
    e.preventDefault()

    runDel(async () => {
      await accountApi.remove(delPw)
      logout()
      navigate('/')
    }, '')
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Manage your account, security, privacy and personal data."
      />

      {/* Account */}
      <section className="card p-5 sm:p-6">
        <SectionHeading
          icon={UserRound}
          title="Account information"
          description="Manage your account details."
        />

        <div className="mb-5 flex items-center gap-3 rounded-xl bg-slate-50 p-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
            <UserRound className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-800">
              {user.fullName}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
              <Mail className="h-3.5 w-3.5" />
              {user.email}
            </p>
          </div>
        </div>

        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={saveName}
        >
          <div className="min-w-[220px] flex-1">
            <label htmlFor="name" className="label">
              Full name
            </label>
            <input
              id="name"
              required
              maxLength={120}
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <button className="btn-primary" disabled={nameState.busy}>
            <Save className="mr-2 inline h-4 w-4" />
            {nameState.busy ? 'Saving...' : 'Save name'}
          </button>
        </form>

        <div className="mt-3">
          <ErrorBox message={nameState.error} />
          <SuccessBox message={nameState.ok} />
        </div>

        <div className="my-6 border-t border-slate-100" />

        <div className="mb-4 flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-slate-500" />
          <h3 className="text-sm font-semibold text-slate-800">
            Change password
          </h3>
        </div>

        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={changePassword}
        >
          <div>
            <label htmlFor="cur" className="label">
              Current password
            </label>
            <input
              id="cur"
              type="password"
              required
              className="input"
              autoComplete="current-password"
              value={pw.currentPassword}
              onChange={(e) => setPw({
                ...pw,
                currentPassword: e.target.value
              })}
            />
          </div>

          <div>
            <label htmlFor="new" className="label">
              New password
            </label>
            <input
              id="new"
              type="password"
              required
              minLength={8}
              className="input"
              autoComplete="new-password"
              value={pw.newPassword}
              onChange={(e) => setPw({
                ...pw,
                newPassword: e.target.value
              })}
            />
            <p className="mt-1 text-xs text-slate-400">
              At least 8 characters.
            </p>
          </div>

          <div className="sm:col-span-2">
            <button className="btn-secondary" disabled={pwState.busy}>
              <LockKeyhole className="mr-2 inline h-4 w-4" />
              {pwState.busy ? 'Updating...' : 'Change password'}
            </button>
          </div>
        </form>

        <div className="mt-3">
          <ErrorBox message={pwState.error} />
          <SuccessBox message={pwState.ok} />
        </div>
      </section>

      {/* Privacy */}
      <section className="card p-5 sm:p-6">
        <SectionHeading
          icon={ShieldCheck}
          title="Privacy and AI processing"
          description="Control whether uploaded document text can be processed by the AI provider."
        />

        <div className="mb-5 rounded-xl bg-slate-50 p-4">
          <p className="text-xs leading-relaxed text-slate-600">
            Your document storage and processing consent was recorded on{' '}
            <strong>{formatDate(user.consentAcceptedAt)}</strong>.
          </p>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-100 p-4 transition hover:border-brand-100 hover:bg-brand-50/30">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 accent-brand-600"
            checked={user.aiProcessingConsent}
            disabled={privState.busy}
            onChange={(e) => changePrivacy(e.target.checked)}
          />

          <span className="min-w-0">
            <strong className="block text-sm text-slate-800">
              Allow AI processing of document text
            </strong>
            <span className="mt-1 block text-xs leading-relaxed text-slate-500">
              When enabled, document text may be sent to Google Gemini
              for summaries and chat answers. When disabled, the app
              uses its simulated response fallback.
            </span>
          </span>
        </label>

        <div className="mt-3">
          <ErrorBox message={privState.error} />
          <SuccessBox message={privState.ok} />
        </div>
      </section>

      {/* Activity */}
      <section className="card p-5 sm:p-6">
        <SectionHeading
          icon={Activity}
          title="Account activity"
          description="A record of recent actions performed on your account."
        />

        <div className="mb-4 flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          Activity entries do not contain document contents.
        </div>

        {audit.loading ? (
          <Spinner />
        ) : audit.error ? (
          <ErrorBox message={audit.error} onRetry={audit.reload} />
        ) : audit.data.length === 0 ? (
          <div className="rounded-xl bg-slate-50 p-5 text-center">
            <Clock3 className="mx-auto mb-2 h-6 w-6 text-slate-400" />
            <p className="text-sm text-slate-500">
              No account activity yet.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {audit.data.slice(0, 15).map((a, i) => (
              <li
                key={i}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-slate-100 p-2 text-slate-500">
                    <Activity className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-medium capitalize text-slate-700">
                    {a.action.replaceAll('_', ' ').toLowerCase()}
                  </span>
                </div>

                <span className="text-xs text-slate-400">
                  {new Date(a.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Danger zone */}
      <section className="card border border-rose-200 p-5 sm:p-6">
        <SectionHeading
          icon={Trash2}
          title="Danger zone"
          description="Permanently remove your MediMind account and associated data."
        />

        <div className="rounded-xl border border-rose-100 bg-rose-50/60 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <p className="text-sm font-semibold text-rose-800">
                Delete account permanently
              </p>
              <p className="mt-1 text-xs leading-relaxed text-rose-700">
                This permanently deletes your account, documents,
                extracted values, summaries, chats and activity log.
                This action cannot be undone.
              </p>
            </div>
          </div>
        </div>

        {!confirmDelete ? (
          <button
            type="button"
            className="btn-secondary mt-4 border-rose-300 text-rose-700 hover:bg-rose-50"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 className="mr-2 inline h-4 w-4" />
            Delete my account
          </button>
        ) : (
          <form
            className="mt-5 space-y-4"
            onSubmit={deleteAccount}
          >
            <div>
              <label htmlFor="delpw" className="label">
                Confirm your password
              </label>
              <input
                id="delpw"
                type="password"
                required
                className="input"
                autoComplete="current-password"
                value={delPw}
                onChange={(e) => setDelPw(e.target.value)}
              />
            </div>

            <ErrorBox message={delState.error} />

            <div className="flex flex-wrap gap-3">
              <button
                className="btn-danger"
                disabled={delState.busy}
              >
                {delState.busy ? 'Deleting...' : 'Permanently delete'}
              </button>

              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setConfirmDelete(false)
                  setDelPw('')
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}
