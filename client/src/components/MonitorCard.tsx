import { useState } from 'react'
import { Link } from 'react-router-dom'
import { deleteMonitor, updateMonitor } from '../api/monitors'
import type { MonitorSummary } from '../types/api'
import EditMonitorForm from './EditMonitorForm'
import { getApiErrorMessage } from '../utils/errors'

export default function MonitorCard({
  monitor,
  onChanged,
}: {
  monitor: MonitorSummary
  onChanged: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const isPaused = monitor.state === 'paused'
  const isUp = monitor.latestCheck?.isUp

  const updateState = async () => {
    setBusy(true)
    setError('')
    try {
      await updateMonitor(monitor.id, { state: isPaused ? 'active' : 'paused' })
      onChanged()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!window.confirm(`Delete "${monitor.name}" and its stored check history?`)) return
    setBusy(true)
    setError('')
    try {
      await deleteMonitor(monitor.id)
      onChanged()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
      setBusy(false)
    }
  }

  return (
    <article className="monitor-card">
      <div className="monitor-card-top">
        <span className={`status-pill ${isPaused ? 'status-paused' : isUp === true ? 'status-up' : isUp === false ? 'status-down' : 'status-unknown'}`}>
          <span className="status-dot" />
          {isPaused ? 'PAUSED' : isUp === true ? 'UP' : isUp === false ? 'DOWN' : 'WAITING'}
        </span>
        <button className="icon-button" aria-label={`Edit ${monitor.name}`} onClick={() => setEditing((current) => !current)} disabled={busy}>•••</button>
      </div>
      {editing ? (
        <EditMonitorForm
          monitor={monitor}
          onSaved={() => {
            setEditing(false)
            onChanged()
          }}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <>
          <Link className="monitor-title" to={`/monitors/${encodeURIComponent(monitor.id)}`}>
            {monitor.name}
          </Link>
          {monitor.url && <p className="monitor-url">{monitor.url}</p>}
          <div className="monitor-stats">
            <div>
              <span className="stat-label">30-day uptime</span>
              <strong>{monitor.uptimePercentage === null ? '—' : `${monitor.uptimePercentage.toFixed(2)}%`}</strong>
            </div>
            <div>
              <span className="stat-label">Avg. response</span>
              <strong>{monitor.averageResponseTimeMs === null ? '—' : `${Math.round(monitor.averageResponseTimeMs)} ms`}</strong>
            </div>
          </div>
          <div className="monitor-card-footer">
            <span>{monitor.isPublic ? 'Public monitor' : 'Private monitor'}</span>
            <div className="button-row">
              <button className="button button-small button-quiet" onClick={updateState} disabled={busy}>
                {busy ? 'Please wait…' : isPaused ? 'Resume' : 'Pause'}
              </button>
              <button className="button button-small button-danger-quiet" onClick={remove} disabled={busy}>
                Delete
              </button>
            </div>
          </div>
        </>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </article>
  )
}
