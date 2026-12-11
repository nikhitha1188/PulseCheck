import { useState, type FormEvent } from 'react'
import { updateMonitor } from '../api/monitors'
import type { MonitorSummary } from '../types/api'
import { getApiErrorMessage } from '../utils/errors'

export default function EditMonitorForm({
  monitor,
  onSaved,
  onCancel,
}: {
  monitor: MonitorSummary
  onSaved: () => void
  onCancel: () => void
}) {
  const [name, setName] = useState(monitor.name)
  const [url, setUrl] = useState(monitor.url ?? '')
  const [isPublic, setIsPublic] = useState(monitor.isPublic)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    try {
      const parsed = new URL(url)
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error()
    } catch {
      setError('Enter a valid HTTP or HTTPS website URL.')
      return
    }
    if (!name.trim()) {
      setError('Monitor name is required.')
      return
    }
    setSubmitting(true)
    try {
      await updateMonitor(monitor.id, { name: name.trim(), url: url.trim(), isPublic })
      onSaved()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="edit-monitor-form form-stack" onSubmit={submit}>
      <label>
        Monitor name
        <input value={name} onChange={(event) => setName(event.target.value)} required maxLength={100} />
      </label>
      <label>
        Website URL
        <input type="url" value={url} onChange={(event) => setUrl(event.target.value)} required maxLength={2048} />
      </label>
      <label className="checkbox-row">
        <input type="checkbox" checked={isPublic} onChange={(event) => setIsPublic(event.target.checked)} />
        <span>Public on status page</span>
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="button-row">
        <button className="button button-primary" disabled={submitting}>
          {submitting ? 'Saving…' : 'Save changes'}
        </button>
        <button type="button" className="button button-quiet" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
