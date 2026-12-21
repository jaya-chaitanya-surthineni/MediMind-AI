
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bot, MessageSquare, Plus, Send, Trash2, User,
  Sparkles, ShieldCheck, FileText, Stethoscope,
  Clock3, PanelLeftClose, Activity
} from 'lucide-react'
import { chatApi, errorMessage } from '../api/client.js'
import { useAsync } from '../components/hooks.js'
import {
  Disclaimer, ErrorBox, SimulatedBanner, Spinner
} from '../components/ui.jsx'

const SUGGESTIONS = [
  {
    icon: Activity,
    title: 'Track my results',
    question: 'How has my hemoglobin changed over time?'
  },
  {
    icon: FileText,
    title: 'Understand my report',
    question: 'Which of my values are outside the report range?'
  },
  {
    icon: Stethoscope,
    title: 'Explain a test',
    question: 'What does my LDL cholesterol result mean?'
  }
]

export default function Assistant() {
  const sessions = useAsync(() => chatApi.sessions(), [])
  const [activeId, setActiveId] = useState(null)
  const [messages, setMessages] = useState([])
  const [loadingMsgs, setLoadingMsgs] = useState(false)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const endRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending])

  const open = async (id) => {
    setActiveId(id)
    setError('')
    setLoadingMsgs(true)

    try {
      setMessages(await chatApi.messages(id))
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoadingMsgs(false)
    }
  }

  const newChat = () => {
    setActiveId(null)
    setMessages([])
    setError('')
    setInput('')
    inputRef.current?.focus()
  }

  const send = async (text) => {
    const message = (text ?? input).trim()
    if (!message || sending) return

    setSending(true)
    setError('')
    setInput('')

    setMessages((m) => [
      ...m,
      {
        id: `tmp-${Date.now()}`,
        role: 'USER',
        content: message,
        sources: []
      }
    ])

    try {
      const reply = await chatApi.send({
        sessionId: activeId,
        message
      })

      setMessages((m) => [
        ...m.filter((x) => !String(x.id).startsWith('tmp-')),
        reply.userMessage,
        reply.assistantMessage
      ])

      if (!activeId) {
        setActiveId(reply.sessionId)
        sessions.reload()
      }
    } catch (e) {
      setMessages((m) =>
        m.filter((x) => !String(x.id).startsWith('tmp-'))
      )
      setInput(message)
      setError(errorMessage(e))
    } finally {
      setSending(false)
      inputRef.current?.focus()
    }
  }

  const remove = async (id) => {
    if (!window.confirm('Delete this conversation?')) return

    try {
      await chatApi.remove(id)
      if (id === activeId) newChat()
      sessions.reload()
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <div className="space-y-5">

      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-brand-600" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              AI Health Assistant
            </h1>
          </div>
          <p className="text-sm text-slate-500">
            Understand your medical reports through conversations.
          </p>
        </div>

        <button
          className="btn-secondary"
          onClick={newChat}
        >
          <Plus className="h-4 w-4" />
          New chat
        </button>
      </div>

      <Disclaimer />

      {/* Main chat layout */}
      <div className={`grid gap-4 ${sidebarOpen ? 'lg:grid-cols-[260px_minmax(0,1fr)]' : 'grid-cols-1'}`}>

        {/* Conversation sidebar */}
        {sidebarOpen && (
          <aside className="card flex flex-col p-3 lg:min-h-[620px]">
            <div className="mb-3 flex items-center justify-between px-2">
              <h2 className="text-sm font-semibold text-slate-800">
                Conversations
              </h2>
              <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-500">
                {sessions.data?.length || 0}
              </span>
            </div>

            <button
              className="btn-primary mb-4 w-full justify-center"
              onClick={newChat}
            >
              <Plus className="h-4 w-4" />
              Start new conversation
            </button>

            <div className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
              Recent chats
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {sessions.loading ? (
                <Spinner label="" />
              ) : sessions.error ? (
                <ErrorBox message={sessions.error} onRetry={sessions.reload} />
              ) : sessions.data.length === 0 ? (
                <div className="px-3 py-8 text-center">
                  <MessageSquare className="mx-auto mb-2 h-7 w-7 text-slate-300" />
                  <p className="text-xs text-slate-500">
                    No conversations yet.
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Start a chat to see it here.
                  </p>
                </div>
              ) : (
                <ul className="space-y-1">
                  {sessions.data.map((s) => (
                    <li
                      key={s.id}
                      className={`group flex items-center gap-1 rounded-xl p-2 transition ${
                        s.id === activeId
                          ? 'bg-brand-50 text-brand-700'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <button
                        className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs"
                        onClick={() => open(s.id)}
                      >
                        <MessageSquare className="h-4 w-4 shrink-0 opacity-60" />
                        <span className="truncate">{s.title}</span>
                      </button>

                      <button
                        aria-label={`Delete conversation ${s.title}`}
                        onClick={() => remove(s.id)}
                        className="rounded-lg p-1.5 text-slate-400 opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100 focus:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/60 p-3">
              <div className="mb-2 flex items-center gap-2 text-blue-700">
                <ShieldCheck className="h-4 w-4" />
                <span className="text-xs font-semibold">
                  Privacy reminder
                </span>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-600">
                Ask questions about your uploaded reports. Avoid sharing
                unnecessary personal information.
              </p>
            </div>
          </aside>
        )}

        {/* Chat window */}
        <section className="card flex min-h-[620px] min-w-0 flex-col overflow-hidden">

          {/* Chat header */}
          <div className="flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-brand-600"
                aria-label={sidebarOpen ? 'Hide conversations' : 'Show conversations'}
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm">
                <Bot className="h-5 w-5" />
              </div>

              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold text-slate-900">
                  MediMind AI
                </h2>
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Medical report assistant
                </div>
              </div>
            </div>

            <div className="hidden items-center gap-1.5 rounded-full bg-slate-50 px-3 py-1.5 text-xs text-slate-500 sm:flex">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Report-grounded answers
            </div>
          </div>

          {/* Messages area */}
          <div
            className="flex-1 space-y-5 overflow-y-auto bg-gradient-to-b from-slate-50/70 to-white p-4 sm:p-6"
            style={{ maxHeight: '65vh', minHeight: '420px' }}
            aria-live="polite"
          >
            {loadingMsgs ? (
              <Spinner />
            ) : messages.length === 0 ? (

              /* Welcome screen */
              <div className="mx-auto flex max-w-xl flex-col items-center py-8 text-center sm:py-12">
                <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-100 to-indigo-100 text-brand-600 shadow-sm">
                  <Bot className="h-10 w-10" />
                </div>

                <span className="mb-2 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                  Your health companion
                </span>

                <h3 className="text-xl font-bold text-slate-900 sm:text-2xl">
                  Hello! How can I help?
                </h3>

                <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
                  Ask me about your uploaded medical reports. I'll help
                  explain the information in simple language.
                </p>

                <div className="mt-8 w-full text-left">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Try asking
                  </p>

                  <div className="grid gap-3">
                    {SUGGESTIONS.map((s) => {
                      const Icon = s.icon

                      return (
                        <button
                          key={s.question}
                          onClick={() => send(s.question)}
                          disabled={sending}
                          className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-300 hover:bg-blue-50/50 hover:shadow-sm disabled:opacity-50"
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-white">
                            <Icon className="h-5 w-5" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-slate-800">
                              {s.title}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {s.question}
                            </p>
                          </div>

                          <Send className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-brand-600" />
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

            ) : (

              /* Conversation messages */
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex gap-3 ${
                    m.role === 'USER' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {m.role !== 'USER' && (
                    <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm">
                      <Bot className="h-5 w-5" />
                    </div>
                  )}

                  <div
                    className={`min-w-0 max-w-[88%] rounded-2xl px-4 py-3 text-sm shadow-sm sm:max-w-[80%] ${
                      m.role === 'USER'
                        ? 'rounded-tr-sm bg-gradient-to-br from-brand-600 to-blue-700 text-white'
                        : 'rounded-tl-sm border border-slate-100 bg-white text-slate-800'
                    }`}
                  >
                    {m.role !== 'USER' && m.simulated && (
                      <div className="mb-3">
                        <SimulatedBanner />
                      </div>
                    )}

                    <p className="whitespace-pre-line break-words leading-7">
                      {m.content}
                    </p>

                    {m.sources?.length > 0 && (
                      <div className={`mt-4 border-t pt-3 ${
                        m.role === 'USER'
                          ? 'border-white/20'
                          : 'border-slate-100'
                      }`}>
                        <div className="mb-2 flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 text-brand-600" />
                          <span className="text-[11px] font-semibold text-slate-500">
                            Report sources
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {m.sources.map((s) => (
                            <Link
                              key={`${s.documentId}-${s.page}`}
                              to={`/app/records/${s.documentId}?page=${s.page}`}
                              className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] font-medium text-blue-700 ring-1 ring-blue-100 transition hover:bg-blue-100"
                            >
                              {s.title} · Page {s.page}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {m.role === 'USER' && (
                    <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-600">
                      <User className="h-5 w-5" />
                    </div>
                  )}
                </div>
              ))
            )}

            {/* AI thinking indicator */}
            {sending && (
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Bot className="h-5 w-5" />
                </div>
                <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">
                      Searching your records
                    </span>
                    <span className="flex gap-1">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:150ms]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:300ms]" />
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Input area */}
          <div className="border-t border-slate-100 bg-white p-3 sm:p-4">
            <ErrorBox message={error} />

            <form
              className="mt-2 flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 transition focus-within:border-brand-400 focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-100"
              onSubmit={(e) => {
                e.preventDefault()
                send()
              }}
            >
              <label htmlFor="chat-input" className="sr-only">
                Your question
              </label>

              <input
                ref={inputRef}
                id="chat-input"
                className="min-w-0 flex-1 border-0 bg-transparent px-2 py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:ring-0"
                placeholder="Ask about your medical reports..."
                maxLength={1000}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={sending}
              />

              <button
                type="submit"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-blue-700 text-white shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                disabled={sending || !input.trim()}
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-2 text-center text-[10px] text-slate-400">
              AI can make mistakes. Verify important information with your healthcare professional.
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
