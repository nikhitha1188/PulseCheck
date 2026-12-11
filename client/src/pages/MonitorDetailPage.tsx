import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getMonitor } from '../api/monitors'
import { getMonitorHistory } from '../api/history'
import type { CheckHistoryResponse, Monitor, MonitorCheck } from '../types/api'
import { getApiErrorMessage } from '../utils/errors'

export default function MonitorDetailPage() {
  const { id = '' } = useParams()
  const [monitor, setMonitor] = useState<Monitor | null>(null)
  const [history, setHistory] = useState<CheckHistoryResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!id) {
      setError('Monitor id is missing from this address.')
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const [monitorResult, historyResult] = await Promise.all([
        getMonitor(id),
        getMonitorHistory(id, { page: 1, limit: 100 }),
      ])
      setMonitor(monitorResult.monitor)
      setHistory(historyResult)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  const checks = history?.checks ?? []
  const chartData = useMemo(
    () =>
      [...checks]
        .reverse()
        .map((check: MonitorCheck) => ({
          time: new Date(check.checkedAt).toLocaleString(),
          responseTimeMs: check.responseTimeMs,
          isUp: check.isUp,
        })),
    [checks],
  )

  if (loading) {
    return <main className="page-content"><div className="state-panel"><span className="spinner" /> Loading monitor history…</div></main>
  }
  if (error || !monitor) {
    return (
      <main className="page-content">
        <div className="state-panel state-error" role="alert">
          <strong>Couldn’t load this monitor</strong>
          <span>{error || 'Monitor not found.'}</span>
          <button className="button button-secondary" onClick={() => void load()}>Try again</button>
          <Link to="/">Back to monitors</Link>
        </div>
      </main>
    )
  }

  const latest = checks[0]
  return (
    <main className="page-content detail-page">
      <Link to="/" className="back-link">← All monitors</Link>
      <section className="detail-heading">
        <div>
          <p className="eyebrow">MONITOR DETAILS</p>
          <h1>{monitor.name}</h1>
          <p className="monitor-url">{monitor.url}</p>
        </div>
        <span className={`status-pill ${monitor.state === 'paused' ? 'status-paused' : latest?.isUp ? 'status-up' : latest ? 'status-down' : 'status-unknown'}`}>
          <span className="status-dot" />
          {monitor.state === 'paused' ? 'PAUSED' : latest ? latest.isUp ? 'UP' : 'DOWN' : 'WAITING'}
        </span>
      </section>

      <section className="detail-summary">
        <div><span className="stat-label">Monitoring state</span><strong>{monitor.state === 'active' ? 'Active' : 'Paused'}</strong></div>
        <div><span className="stat-label">Recorded checks</span><strong>{history?.total ?? 0}</strong></div>
        <div>
          <span className="stat-label">Latest HTTP status</span>
          <strong>{latest?.statusCode ?? '—'}</strong>
        </div>
        <div>
          <span className="stat-label">Latest response time</span>
          <strong>{latest?.responseTimeMs == null ? '—' : `${latest.responseTimeMs} ms`}</strong>
        </div>
      </section>

      <section className="content-card chart-card">
        <div className="section-heading">
          <div>
            <h2>Response time</h2>
            <p>Recent checks from the backend history.</p>
          </div>
          <span className="chart-unit">Milliseconds</span>
        </div>
        {chartData.length === 0 || !chartData.some((point) => point.responseTimeMs !== null) ? (
          <div className="state-panel empty-state">Response-time data will appear after successful checks.</div>
        ) : (
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 12, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid stroke="#e8edf4" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="time" tick={{ fill: '#788499', fontSize: 11 }} minTickGap={28} />
                <YAxis
                  width={55}
                  tick={{ fill: '#788499', fontSize: 11 }}
                  tickFormatter={(value: number) => `${value} ms`}
                />
                <Tooltip
                  formatter={(value) => [value == null ? 'No response' : `${value} ms`, 'Response time']}
                  contentStyle={{ borderRadius: 10, borderColor: '#e5eaf1' }}
                />
                <Line
                  type="monotone"
                  dataKey="responseTimeMs"
                  stroke="#5368e8"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#5368e8', strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="content-card history-card">
        <div className="section-heading">
          <div><h2>Recent checks</h2><p>Most recent recorded attempts.</p></div>
          <span className="section-count">{history?.total ?? 0} checks</span>
        </div>
        {checks.length === 0 ? (
          <div className="state-panel empty-state">No checks have been recorded for this monitor yet.</div>
        ) : (
          <div className="table-scroll">
            <table className="checks-table">
              <thead>
                <tr><th>Time</th><th>Result</th><th>HTTP status</th><th>Response time</th><th>Details</th></tr>
              </thead>
              <tbody>
                {checks.map((check) => (
                  <tr key={`${check.checkedAt}-${check.statusCode ?? 'none'}`}>
                    <td>{new Date(check.checkedAt).toLocaleString()}</td>
                    <td><span className={`result-label ${check.isUp ? 'text-green' : 'text-red'}`}>{check.isUp ? 'UP' : 'DOWN'}</span></td>
                    <td>{check.statusCode ?? '—'}</td>
                    <td>{check.responseTimeMs == null ? '—' : `${check.responseTimeMs} ms`}</td>
                    <td>{check.failureCategory ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}
