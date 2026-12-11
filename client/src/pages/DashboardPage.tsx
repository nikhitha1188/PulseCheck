import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getDashboard } from '../api/dashboard'
import { getStatusPageSettings, updateStatusPageSettings } from '../api/statusPage'
import AddMonitorForm from '../components/AddMonitorForm'
import MonitorCard from '../components/MonitorCard'
import type { DashboardResponse, StatusPageSettings } from '../types/api'
import { getApiErrorMessage } from '../utils/errors'

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null)
  const [statusSettings, setStatusSettings] = useState<StatusPageSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusError, setStatusError] = useState('')
  const [updatingStatus, setUpdatingStatus] = useState(false)

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [data, settings] = await Promise.all([
        getDashboard(30),
        getStatusPageSettings(),
      ])
      setDashboard(data)
      setStatusSettings(settings)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadDashboard()
  }, [loadDashboard])

  const toggleStatusPage = async () => {
    if (!statusSettings) return
    setUpdatingStatus(true)
    setStatusError('')
    try {
      setStatusSettings(await updateStatusPageSettings(!statusSettings.enabled))
    } catch (requestError) {
      setStatusError(getApiErrorMessage(requestError))
    } finally {
      setUpdatingStatus(false)
    }
  }

  const monitors = dashboard?.monitors ?? []
  const upCount = monitors.filter((monitor) => monitor.state === 'active' && monitor.latestCheck?.isUp).length
  const downCount = monitors.filter((monitor) => monitor.state === 'active' && monitor.latestCheck?.isUp === false).length

  return (
    <main className="page-content">
      <section className="welcome-row">
        <div>
          <p className="eyebrow">MONITORING OVERVIEW</p>
          <h1>Your monitors</h1>
          <p className="page-subtitle">A clear view of your websites’ availability and performance.</p>
        </div>
        <button className="button button-secondary" onClick={() => void loadDashboard()} disabled={loading}>
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </section>

      <section className="overview-stats" aria-label="Monitor summary">
        <div className="overview-stat"><span>All monitors</span><strong>{loading ? '—' : monitors.length}</strong></div>
        <div className="overview-stat"><span>Currently up</span><strong className="text-green">{loading ? '—' : upCount}</strong></div>
        <div className="overview-stat"><span>Currently down</span><strong className="text-red">{loading ? '—' : downCount}</strong></div>
      </section>

      <div className="dashboard-grid">
        <section className="monitor-section">
          <div className="section-heading">
            <div>
              <h2>Monitored websites</h2>
              <p>Checks run automatically every minute.</p>
            </div>
            {dashboard && <span className="section-count">{monitors.length} total</span>}
          </div>
          {loading ? (
            <div className="state-panel"><span className="spinner" /> Loading your monitors…</div>
          ) : error ? (
            <div className="state-panel state-error" role="alert">
              <strong>Couldn’t load your dashboard</strong>
              <span>{error}</span>
              <button className="button button-secondary" onClick={() => void loadDashboard()}>Try again</button>
            </div>
          ) : monitors.length === 0 ? (
            <div className="state-panel empty-state">
              <span className="empty-icon" aria-hidden="true">◎</span>
              <strong>No monitors yet</strong>
              <span>Add your first website to start tracking uptime.</span>
            </div>
          ) : (
            <div className="monitor-grid">
              {monitors.map((monitor) => (
                <MonitorCard key={monitor.id} monitor={monitor} onChanged={() => void loadDashboard()} />
              ))}
            </div>
          )}
        </section>

        <aside className="dashboard-aside">
          <AddMonitorForm onCreated={() => void loadDashboard()} />
          <section className="status-page-card">
            <p className="eyebrow">SHARE YOUR UPTIME</p>
            <h2>Public status page</h2>
            <p>Share a live, privacy-conscious view of the monitors you’ve made public.</p>
            {statusSettings ? (
              <>
                <label className="toggle-row">
                  <span>{statusSettings.enabled ? 'Status page is enabled' : 'Status page is disabled'}</span>
                  <input
                    type="checkbox"
                    checked={statusSettings.enabled}
                    onChange={() => void toggleStatusPage()}
                    disabled={updatingStatus}
                    aria-label="Enable public status page"
                  />
                </label>
                {statusSettings.enabled && (
                  <Link className="public-link" to={`/status/${statusSettings.slug}`} target="_blank" rel="noreferrer">
                    Open public status page <span aria-hidden="true">↗</span>
                  </Link>
                )}
              </>
            ) : <p className="field-hint">Loading status page settings…</p>}
            {statusError && <p className="form-error" role="alert">{statusError}</p>}
          </section>
        </aside>
      </div>
    </main>
  )
}
