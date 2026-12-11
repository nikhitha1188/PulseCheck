import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getPublicStatusPage } from '../api/statusPage'
import type { PublicStatusResponse } from '../types/api'
import { getApiErrorMessage } from '../utils/errors'

export default function PublicStatusPage() {
  const { slug = '' } = useParams()
  const [status, setStatus] = useState<PublicStatusResponse | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    getPublicStatusPage(slug)
      .then((result) => {
        if (active) setStatus(result)
      })
      .catch((requestError: unknown) => {
        if (active) setError(getApiErrorMessage(requestError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [slug])

  const upCount = status?.monitors.filter((monitor) => monitor.state === 'active' && monitor.latestCheck?.isUp).length ?? 0
  const downCount = status?.monitors.filter((monitor) => monitor.state === 'active' && monitor.latestCheck?.isUp === false).length ?? 0
  const overall = downCount > 0 ? 'Some systems are experiencing issues' : 'All monitored systems operational'

  return (
    <main className="public-status-page">
      <header className="public-header">
        <Link className="brand" to="/"><span className="brand-mark" aria-hidden="true">P</span>PulseCheck</Link>
        <span className="public-label">PUBLIC STATUS</span>
      </header>
      {loading ? (
        <div className="state-panel"><span className="spinner" /> Loading status…</div>
      ) : error || !status ? (
        <div className="state-panel state-error" role="alert">
          <strong>Status page unavailable</strong>
          <span>{error || 'This status page is not available.'}</span>
        </div>
      ) : (
        <div className="public-status-content">
          <p className="eyebrow">{status.name.toUpperCase()}</p>
          <h1>Service status</h1>
          <section className={`overall-status ${downCount > 0 ? 'overall-down' : 'overall-up'}`}>
            <span className="overall-indicator" aria-hidden="true" />
            <div>
              <strong>{overall}</strong>
              <span>Last updated {new Date(status.updatedAt).toLocaleString()}</span>
            </div>
          </section>
          <section className="public-summary">
            <div><strong>{upCount}</strong><span>Operational</span></div>
            <div><strong>{downCount}</strong><span>Experiencing issues</span></div>
            <div><strong>{status.monitors.length}</strong><span>Public services</span></div>
          </section>
          <section className="content-card public-monitor-list">
            <div className="section-heading">
              <div><h2>Services</h2><p>Only services shared by the owner appear here.</p></div>
            </div>
            {status.monitors.length === 0 ? (
              <div className="state-panel empty-state">No public services are listed right now.</div>
            ) : status.monitors.map((monitor) => {
              const isDown = monitor.state === 'active' && monitor.latestCheck?.isUp === false
              const isUp = monitor.state === 'active' && monitor.latestCheck?.isUp === true
              return (
                <article className="public-monitor-row" key={monitor.id}>
                  <div>
                    <strong>{monitor.name}</strong>
                    {monitor.state === 'paused' && <span className="field-hint">Monitoring paused</span>}
                  </div>
                  <span className={`status-pill ${isDown ? 'status-down' : isUp ? 'status-up' : 'status-unknown'}`}>
                    <span className="status-dot" />
                    {monitor.state === 'paused' ? 'PAUSED' : isDown ? 'DOWN' : isUp ? 'UP' : 'WAITING'}
                  </span>
                </article>
              )
            })}
          </section>
        </div>
      )}
      <footer className="public-footer">Powered by PulseCheck</footer>
    </main>
  )
}
