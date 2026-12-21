import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bot, MessageSquare, Plus, Send, Trash2, User } from 'lucide-react'
import { chatApi, errorMessage } from '../api/client.js'
import { useAsync } from '../components/hooks.js'
import { Disclaimer, ErrorBox, SimulatedBanner, Spinner } from '../components/ui.jsx'

const SUGGESTIONS = ['How has my hemoglobin changed over time?', 'Which of my values are outside the report range?', 'What does my LDL cholesterol result mean?']

export default function Assistant() {
  const sessions = useAsync(() => chatApi.sessions(), [])
  const [activeId, setActiveId] = useState(null)
  const [messages, setMessages] = useState([])
  const [loadingMsgs, setLoadingMsgs] = useState(false)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const endRef = useRef(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, sending])

  const open = async (id) => {
    setActiveId(id); setError(''); setLoadingMsgs(true)
    try { setMessages(await chatApi.messages(id)) } catch (e) { setError(errorMessage(e)) } finally { setLoadingMsgs(false) }
  }
  const newChat = () => { setActiveId(null); setMessages([]); setError('') }

  const send = async (text) => {
    const message = (text ?? input).trim()
    if (!message || sending) return
    setSending(true); setError(''); setInput('')
    setMessages((m) => [...m, { id: `tmp-${Date.now()}`, role: 'USER', content: message, sources: [] }])
    try {
      const reply = await chatApi.send({ sessionId: activeId, message })
      setMessages((m) => [...m.filter((x) => !String(x.id).startsWith('tmp-')), reply.userMessage, reply.assistantMessage])
      if (!activeId) { setActiveId(reply.sessionId); sessions.reload() }
    } catch (e) {
      setMessages((m) => m.filter((x) => !String(x.id).startsWith('tmp-')))
      setInput(message)
      setError(errorMessage(e))
    } finally { setSending(false) }
  }

  const remove = async (id) => {
    if (!window.confirm('Delete this conversation?')) return
    try { await chatApi.remove(id); if (id === activeId) newChat(); sessions.reload() } catch (e) { setError(errorMessage(e)) }
  }

  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-semibold tracking-tight text-slate-900">AI health assistant</h1>
        <p className="mt-1 text-sm text-slate-500">Ask questions about your uploaded reports. Answers cite the document and page they came from.</p></div>
      <Disclaimer />
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <aside className="card p-3">
          <button className="btn-primary mb-3 w-full" onClick={newChat}><Plus className="h-4 w-4" /> New conversation</button>
          {sessions.loading ? <Spinner label="" /> : sessions.error ? <ErrorBox message={sessions.error} /> : sessions.data.length === 0 ? (
            <p className="px-2 py-4 text-center text-xs text-slate-500">No conversations yet.</p>
          ) : (
            <ul className="space-y-1">{sessions.data.map((s) => (
              <li key={s.id} className={`group flex items-center gap-1 rounded-xl px-2 py-1.5 ${s.id === activeId ? 'bg-brand-50' : 'hover:bg-slate-50'}`}>
                <button className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm" onClick={() => open(s.id)}><MessageSquare className="h-3.5 w-3.5 shrink-0 text-slate-400" /><span className="truncate">{s.title}</span></button>
                <button aria-label={`Delete conversation ${s.title}`} onClick={() => remove(s.id)} className="rounded p-1 text-slate-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
              </li>))}
            </ul>
          )}
        </aside>

        <section className="card flex min-h-[28rem] flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto p-4" style={{ maxHeight: '60vh' }} aria-live="polite">
            {loadingMsgs ? <Spinner /> : messages.length === 0 ? (
              <div className="py-8 text-center">
                <Bot className="mx-auto mb-2 h-8 w-8 text-brand-500" />
                <p className="font-medium text-slate-800">Ask about your records</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {SUGGESTIONS.map((s) => <button key={s} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50" onClick={() => send(s)}>{s}</button>)}
                </div>
              </div>
            ) : messages.map((m) => (
              <div key={m.id} className={`flex gap-3 ${m.role === 'USER' ? 'justify-end' : ''}`}>
                {m.role !== 'USER' && <div className="mt-1 rounded-full bg-brand-50 p-1.5 text-brand-600"><Bot className="h-4 w-4" /></div>}
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${m.role === 'USER' ? 'bg-brand-600 text-white' : 'bg-slate-50 text-slate-800'}`}>
                  {m.role !== 'USER' && m.simulated && <div className="mb-2"><SimulatedBanner /></div>}
                  <p className="whitespace-pre-line">{m.content}</p>
                  {m.sources?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-200 pt-2">
                      <span className="text-xs text-slate-500">Sources:</span>
                      {m.sources.map((s) => <Link key={`${s.documentId}-${s.page}`} to={`/app/records/${s.documentId}?page=${s.page}`} className="rounded-full bg-white px-2 py-0.5 text-xs text-brand-700 ring-1 ring-brand-100 hover:bg-brand-50">{s.title} · p.{s.page}</Link>)}
                    </div>
                  )}
                </div>
                {m.role === 'USER' && <div className="mt-1 rounded-full bg-slate-100 p-1.5 text-slate-600"><User className="h-4 w-4" /></div>}
              </div>
            ))}
            {sending && <p className="text-xs text-slate-400">Searching your records...</p>}
            <div ref={endRef} />
          </div>
          <div className="border-t border-slate-100 p-3">
            <ErrorBox message={error} />
            <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); send() }}>
              <label htmlFor="chat-input" className="sr-only">Your question</label>
              <input id="chat-input" className="input" placeholder="Ask about a result, e.g. 'What was my last hemoglobin?'" maxLength={1000} value={input} onChange={(e) => setInput(e.target.value)} />
              <button className="btn-primary" disabled={sending || !input.trim()} aria-label="Send message"><Send className="h-4 w-4" /></button>
            </form>
          </div>
        </section>
      </div>
    </div>
  )
}
