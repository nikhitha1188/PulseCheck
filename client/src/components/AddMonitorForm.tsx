import { useState, type FormEvent } from 'react'
import { createMonitor } from '../api/monitors'
import type { CreateMonitorInput } from '../types/api'
import { getApiErrorMessage } from '../utils/errors'

export default function AddMonitorForm({ onCreated }: { onCreated: () => void }) {
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [isPublic, setIsPublic] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    let parsed: URL
    try {
      parsed = new URL(url)
    } catch {
      setError('Enter a valid website URL beginning with http:// or https://.')
      return
    }
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      setError('Monitor URLs must use HTTP or HTTPS.')
      return
    }
    if (!name.trim() || name.trim().length > 100) {
      setError('Monitor name must contain 1 to 100 characters.')
      return
    }

    setSubmitting(true)
    try {
      const input: CreateMonitorInput = { name: name.trim(), url: url.trim(), isPublic }
      await createMonitor(input)
      setName('')
      setUrl('')
      setIsPublic(false)
      onCreated()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="monitor-form form-stack" onSubmit={submit}>
      <div className="form-heading">
        <div>
          <p className="eyebrow">GET STARTED</p>
          <h2>Add a monitor</h2>
        </div>
        <span className="form-icon" aria-hidden="true">＋</span>
      </div>
      <label>
        Monitor name
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Production website" required maxLength={100} />
      </label>
      <label>
        Website URL
        <input type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://example.com" required maxLength={2048} />
      </label>
      <label className="checkbox-row">
        <input type="checkbox" checked={isPublic} onChange={(event) => setIsPublic(event.target.checked)} />
        <span>Show this monitor on my public status page</span>
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-primary" disabled={submitting}>
        {submitting ? 'Adding monitor…' : 'Add monitor'}
      </button>
    </form>
  )
}
