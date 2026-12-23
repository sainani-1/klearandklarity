import { Link } from 'react-router-dom'
import { EmptyState } from '../components/Feedback'
import { useEffect, useState } from 'react'
import api from '../lib/api'

export default function Awareness() {
  const [sessions, setSessions] = useState([])
  useEffect(() => { api.get('/awareness/sessions').then(({ data }) => setSessions(data)).catch(() => setSessions([])) }, [])
  return (
    <div className="container-page py-10">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 via-brand-700 to-slate-900 px-6 py-12 text-white shadow-xl sm:px-10">
        <div className="relative max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-200">Klearity Awareness</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Learn together, move forward.</h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-brand-50 sm:text-base">
            Join live awareness sessions created by the Klear And Klarity team. Session links will appear here
            when an admin schedules an event.
          </p>
        </div>
      </section>

      <div className="mt-8">
        {sessions.length === 0 ? <EmptyState icon="📣" title="No awareness sessions yet">
          New sessions will be listed here with their start time and join link. You can also open a shared meeting
          link directly after signing in.
        </EmptyState> : <div className="grid gap-4 sm:grid-cols-2">{sessions.map(s => <article key={s.id} className="card p-5"><h2 className="font-bold text-slate-900">{s.title}</h2><p className="mt-2 text-sm text-slate-600">{s.description}</p><p className="mt-3 text-xs text-slate-500">{new Date(s.startsAt).toLocaleString()}</p><a className="btn-primary mt-4 inline-flex" href={s.sharePath}>Open meeting</a></article>)}</div>}
      </div>
      <p className="mt-5 text-center text-sm text-slate-500">
        Looking for career guidance? <Link to="/career-tree" className="font-semibold text-brand-700 hover:underline">Explore the Career Tree</Link>
      </p>
    </div>
  )
}
