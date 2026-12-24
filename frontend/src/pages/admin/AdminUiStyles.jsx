import { useEffect, useMemo, useState } from 'react'
import api from '../../lib/api'
import { Alert } from '../../components/Feedback'
import { ButtonSpinner } from '../../components/Spinner'
import { useSettings } from '../../lib/settings'
import { DEFAULT_UI_STYLE, UI_STYLES, applyUiStyle } from '../../lib/uiStyles'

const FALLBACK = {
  companyName: 'Klear And Klarity', tagline: '', aboutText: '', contactEmail: '',
  contactPhone: '', address: '', logoPath: '/logo.jpeg', themeKey: 'nocturne',
  uiStyleKey: DEFAULT_UI_STYLE.key,
}

export default function AdminUiStyles() {
  const { refresh } = useSettings()
  const [form, setForm] = useState(FALLBACK)
  const [selected, setSelected] = useState(DEFAULT_UI_STYLE.key)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/public/settings', { params: { _ts: Date.now() } })
      .then(({ data }) => {
        const next = { ...FALLBACK, ...data }
        setForm(next)
        setSelected(next.uiStyleKey || DEFAULT_UI_STYLE.key)
      })
      .catch(() => setError('Could not load the current UI style.'))
  }, [])

  const active = useMemo(
    () => UI_STYLES.find((style) => style.key === selected) || DEFAULT_UI_STYLE,
    [selected],
  )

  const choose = (key) => {
    setSelected(key)
    applyUiStyle(key)
    setMessage('Previewing UI style. Save to make it live for everyone.')
  }

  const save = async () => {
    setBusy(true); setError(''); setMessage('')
    try {
      const { data } = await api.put('/admin/settings', { ...form, uiStyleKey: selected })
      await refresh(data)
      setForm({ ...FALLBACK, ...data })
      setMessage(`${active.name} is now the live website layout.`)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save the UI style.')
    } finally { setBusy(false) }
  }

  return (
    <section className="space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-700">Layout system</p>
        <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Change UI style</h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          These presets change the actual interface language: spacing, density, panel shapes, navigation, shadows, typography and motion.
        </p>
      </header>

      {message && <Alert tone="success">{message}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <div className="ui-style-feature card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Selected layout</p>
          <h3 className="mt-1 text-xl font-bold text-slate-900">{active.icon} {active.name}</h3>
          <p className="mt-1 text-sm text-slate-600">{active.description}</p>
        </div>
        <button type="button" className="btn-primary" onClick={save} disabled={busy}>
          {busy ? <ButtonSpinner label="Publishing..." /> : 'Publish UI style'}
        </button>
      </div>

      <div className="ui-style-grid">
        {UI_STYLES.map((style) => {
          const selectedStyle = style.key === selected
          return (
            <button
              key={style.key}
              type="button"
              aria-pressed={selectedStyle}
              onClick={() => choose(style.key)}
              className={`ui-style-card card ${selectedStyle ? 'ui-style-card-active' : ''}`}
            >
              <span className={`ui-style-art ui-style-art-${style.key}`} aria-hidden="true">
                <i /><i /><i /><i />
              </span>
              <span className="ui-style-card-copy">
                <strong>{style.icon} {style.name}</strong>
                <small>{style.description}</small>
              </span>
              {selectedStyle && <span className="ui-style-check">✓</span>}
            </button>
          )
        })}
      </div>
    </section>
  )
}
