import { useCallback, useEffect, useState } from 'react'
import api from '../../lib/api'
import { Alert } from '../../components/Feedback'
import { PageLoader, ButtonSpinner } from '../../components/Spinner'

function ImportPage() {
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const upload = async (event) => {
    event.preventDefault()
    if (!file) return setError('Choose an Excel file first.')
    setBusy(true)
    setError('')
    setResult(null)
    try {
      const body = new FormData()
      body.append('file', file)
      const response = await api.post('/admin/data/registrations/upload', body, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setResult(response.data)
      setFile(null)
      event.target.reset()
    } catch (err) {
      setError(err.response?.data?.message ?? 'The workbook could not be imported.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-700">Admin data</p>
        <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Upload registrations</h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Upload the first worksheet from an .xlsx or .xls file. Existing email addresses and duplicate emails
          in the same workbook are skipped automatically.
        </p>
      </div>
      <form onSubmit={upload} className="card space-y-4 p-6">
        <label className="block text-sm font-semibold text-slate-800" htmlFor="registration-file">
          Excel workbook
        </label>
        <input
          id="registration-file"
          type="file"
          accept=".xlsx,.xls"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        />
        <p className="text-xs text-slate-500">
          Required columns: <code>email</code> and <code>full_name</code>. Optional columns match the existing
          registrations screen.
        </p>
        {error && <Alert tone="error">{error}</Alert>}
        <button disabled={busy} className="btn-primary" type="submit">
          {busy ? <ButtonSpinner label="Importing..." /> : 'Import registrations'}
        </button>
      </form>
      {result && (
        <div className="card space-y-3 p-6">
          <h3 className="font-bold text-slate-900">Import complete</h3>
          <p className="text-sm text-slate-600">
            Imported <strong>{result.imported}</strong>, skipped <strong>{result.skipped}</strong>, invalid{' '}
            <strong>{result.invalid}</strong>.
          </p>
          {[...(result.invalidRows ?? []), ...(result.skippedRows ?? [])].map((row) => (
            <p key={`${row.row}-${row.reason}`} className="text-sm text-amber-700">
              Row {row.row}: {row.reason}
            </p>
          ))}
        </div>
      )}
    </section>
  )
}

function ImportedList() {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    try {
      const response = await api.get('/admin/data/registrations')
      setRows(response.data)
    } catch (err) {
      setError(err.response?.data?.message ?? 'Could not load imported registrations.')
    }
  }, [])
  useEffect(() => { load() }, [load])

  if (error) return <Alert tone="error">{error}</Alert>
  if (!rows) return <PageLoader label="Loading registrations..." />

  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-700">Admin data</p>
        <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Imported registrations</h2>
        <p className="mt-2 text-sm text-slate-600">These accounts are included in the normal registered-users records.</p>
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>{['Name', 'Email', 'Contact', 'Role', 'Verified', 'Enabled', 'Created'].map((heading) => <th key={heading} className="px-4 py-3">{heading}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="px-4 py-3 font-semibold text-slate-900">{row.fullName}</td>
                <td className="px-4 py-3 text-slate-600">{row.email}</td>
                <td className="px-4 py-3 text-slate-600">{row.contactNumber}</td>
                <td className="px-4 py-3 text-slate-600">{row.role}</td>
                <td className="px-4 py-3">{row.emailVerified ? 'Yes' : 'No'}</td>
                <td className="px-4 py-3">{row.enabled ? 'Yes' : 'No'}</td>
                <td className="px-4 py-3 text-slate-500">{row.createdAt ? new Date(row.createdAt).toLocaleString() : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export function AdminRegistrationImport() { return <ImportPage /> }
export function AdminImportedRegistrations() { return <ImportedList /> }
