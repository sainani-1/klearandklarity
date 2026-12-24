import { useEffect, useMemo, useState } from 'react'
import api from '../../lib/api'
import { Alert } from '../../components/Feedback'
import { ButtonSpinner } from '../../components/Spinner'
import { useSettings } from '../../lib/settings'
import { DEFAULT_THEME, THEMES, applyTheme } from '../../lib/themes'

const FALLBACK = {
  companyName: 'Klear And Klarity',
  tagline: '',
  aboutText: '',
  contactEmail: '',
  contactPhone: '',
  address: '',
  logoPath: '/logo.jpeg',
  themeKey: DEFAULT_THEME.key,
}

export default function AdminThemes() {
  const { refresh } = useSettings()
  const [form, setForm] = useState(FALLBACK)
  const [selected, setSelected] = useState(DEFAULT_THEME.key)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/public/settings', { params: { _ts: Date.now() } })
      .then(({ data }) => {
        const next = { ...FALLBACK, ...data }
        setForm(next)
        setSelected(next.themeKey || DEFAULT_THEME.key)
      })
      .catch(() => setError('Could not load the current website theme.'))
  }, [])

  const activeTheme = useMemo(
    () => THEMES.find((theme) => theme.key === selected) || DEFAULT_THEME,
    [selected],
  )

  const choose = (key) => {
    setSelected(key)
    applyTheme(key)
    setMessage('Previewing theme. Save to publish it for everyone.')
  }

  const save = async () => {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const { data } = await api.put('/admin/settings', { ...form, themeKey: selected })
      await refresh(data)
      setForm({ ...FALLBACK, ...data })
      setMessage(`${activeTheme.name} is now live across the website.`)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save the website theme.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-700">Appearance</p>
        <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Website themes</h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Choose one of 36 ready-to-use palettes. The selected theme is stored globally and applies to every page for every visitor.
        </p>
      </header>

      {message && <Alert tone="success">{message}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <div className="theme-picker-preview card overflow-hidden p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Selected theme</p>
            <h3 className="mt-1 text-xl font-bold text-slate-900">{activeTheme.name}</h3>
            <p className="mt-1 text-sm text-slate-600">{activeTheme.mode === 'dark' ? 'Dark mode' : 'Light mode'}</p>
          </div>
          <button type="button" className="btn-primary" onClick={save} disabled={busy}>
            {busy ? <ButtonSpinner label="Publishing..." /> : 'Publish theme'}
          </button>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl p-3" style={{ background: activeTheme.colors[0] }}>
          <span className="h-16 rounded-lg" style={{ background: activeTheme.colors[1] }} />
          <span className="h-16 rounded-lg border border-white/20" style={{ background: activeTheme.colors[2] }} />
          <span className="h-16 rounded-lg border border-white/10" style={{ background: activeTheme.colors[0] }} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {THEMES.map((theme) => {
          const isSelected = theme.key === selected
          return (
            <button
              key={theme.key}
              type="button"
              onClick={() => choose(theme.key)}
              aria-pressed={isSelected}
              className={`theme-choice card text-left ${isSelected ? 'theme-choice-selected' : ''}`}
            >
              <span className="theme-choice-swatches" style={{ background: theme.colors[0] }}>
                <i style={{ background: theme.colors[1] }} />
                <i style={{ background: theme.colors[2] }} />
              </span>
              <span className="theme-choice-copy">
                <strong>{theme.name}</strong>
                <small>{theme.mode === 'dark' ? 'Dark' : 'Light'}</small>
              </span>
              {isSelected && <span className="theme-choice-check">✓</span>}
            </button>
          )
        })}
      </div>
    </section>
  )
}
