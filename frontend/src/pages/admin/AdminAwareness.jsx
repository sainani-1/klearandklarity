import { useEffect, useState } from 'react'
import api from '../../lib/api'
import { Alert } from '../../components/Feedback'

const blank = { title: '', description: '', startsAt: '', endsAt: '', published: true }

export default function AdminAwareness() {
  const [form, setForm] = useState(blank)
  const [sessions, setSessions] = useState([])
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const load = async () => { try { setSessions((await api.get('/admin/awareness/sessions')).data) } catch (e) { setError(e.response?.data?.message ?? 'Could not load sessions.') } }
  useEffect(() => { load() }, [])
  const submit = async (event) => {
    event.preventDefault(); setError(''); setMessage('')
    try { await api.post('/admin/awareness/sessions', { ...form, startsAt: new Date(form.startsAt).toISOString(), endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : '' }); setForm(blank); setMessage('Awareness session created.'); load() }
    catch (e) { setError(e.response?.data?.message ?? 'Could not create the session.') }
  }
  const remove = async (id) => { if (window.confirm('Delete this awareness session?')) { await api.delete(`/admin/awareness/sessions/${id}`); load() } }
  return <section className="space-y-6">
    <div><p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-700">Awareness</p><h2 className="mt-1 text-2xl font-extrabold text-slate-900">Create sessions</h2><p className="mt-2 text-sm text-slate-600">Create an event and share its generated meeting link.</p></div>
    {(error || message) && <Alert tone={error ? 'error' : 'success'}>{error || message}</Alert>}
    <form onSubmit={submit} className="card grid gap-4 p-6 sm:grid-cols-2">
      <label className="text-sm font-semibold text-slate-700">Title<input required className="input mt-1" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></label>
      <label className="text-sm font-semibold text-slate-700">Start time<input required type="datetime-local" className="input mt-1" value={form.startsAt} onChange={e => setForm({ ...form, startsAt: e.target.value })} /></label>
      <label className="text-sm font-semibold text-slate-700">End time<input type="datetime-local" className="input mt-1" value={form.endsAt} onChange={e => setForm({ ...form, endsAt: e.target.value })} /></label>
      <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Description<textarea className="input mt-1 min-h-24" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
      <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 sm:col-span-2"><input type="checkbox" checked={form.published} onChange={e => setForm({ ...form, published: e.target.checked })} /> Publish for students</label>
      <button className="btn-primary sm:col-span-2" type="submit">Create awareness session</button>
    </form>
    <div className="space-y-3">{sessions.map(s => <article key={s.id} className="card flex flex-wrap items-center justify-between gap-4 p-5"><div><h3 className="font-bold text-slate-900">{s.title}</h3><p className="mt-1 text-sm text-slate-500">{new Date(s.startsAt).toLocaleString()}</p><code className="mt-2 block text-xs text-brand-700">{window.location.origin}{s.sharePath}</code></div><button className="btn-secondary text-rose-700" onClick={() => remove(s.id)}>Delete</button></article>)}</div>
  </section>
}
