import { useState } from 'react'
import { PreviewBanner } from '../../../components/PreviewBanner'

type AlertSeverity = 'All' | 'High' | 'Medium' | 'Low'

interface AlertItem {
  id: string
  title: string
  detail: string
  severity: Exclude<AlertSeverity, 'All'>
  timestamp: string
  acknowledged: boolean
}

const initialAlerts: AlertItem[] = [
  {
    id: 'al-1',
    title: 'Sector concentration above target band',
    detail: 'Technology exposure reached 32.4% in the sample portfolio, exceeding the 25.0% sample guardrail.',
    severity: 'Medium',
    timestamp: 'Oct 28, 2024 · 09:42 UTC',
    acknowledged: false,
  },
  {
    id: 'al-2',
    title: 'Pending operating outflow awaiting settlement',
    detail: 'Cloud Infrastructure Retainer ($1,240.00 USD) has been pending for 48 hours.',
    severity: 'Low',
    timestamp: 'Oct 27, 2024 · 14:15 UTC',
    acknowledged: false,
  },
  {
    id: 'al-3',
    title: 'Unusual after-hours API token refresh',
    detail: 'Illustrative security check: verify unrecognized session activity in workspace audit logs.',
    severity: 'High',
    timestamp: 'Oct 25, 2024 · 03:11 UTC',
    acknowledged: false,
  },
]

export function AlertsPage() {
  const [alerts, setAlerts] = useState(initialAlerts)
  const [severityFilter, setSeverityFilter] = useState<AlertSeverity>('All')

  function toggleAcknowledge(id: string) {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, acknowledged: !a.acknowledged } : a))
    )
  }

  const visible =
    severityFilter === 'All'
      ? alerts
      : alerts.filter((a) => a.severity === severityFilter)

  return (
    <>
      <section className="welcome-row">
        <div>
          <div className="eyebrow">MONITORING &amp; ANOMALIES</div>
          <h1>Risk alerts</h1>
          <p className="subtitle">
            Review threshold breaches, pending settlements, and security notifications.
          </p>
        </div>
        <span className="snapshot-label">
          {alerts.filter((a) => !a.acknowledged).length} unreviewed
        </span>
      </section>

      <PreviewBanner />

      <div className="filter-bar">
        <div className="pill-group" role="group" aria-label="Filter alerts by severity">
          {(['All', 'High', 'Medium', 'Low'] as AlertSeverity[]).map((sev) => (
            <button
              key={sev}
              type="button"
              className={`pill-btn ${severityFilter === sev ? 'active' : ''}`}
              onClick={() => setSeverityFilter(sev)}
            >
              {sev}
            </button>
          ))}
        </div>
      </div>

      <div className="alerts-list">
        {visible.map((alert) => {
          const badgeClass =
            alert.severity === 'High'
              ? 'badge-danger'
              : alert.severity === 'Medium'
                ? 'badge-warning'
                : 'badge-neutral'

          return (
            <article className="alert-card" key={alert.id}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className={`badge ${badgeClass}`}>{alert.severity}</span>
                  <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>{alert.timestamp}</span>
                </div>
                <h3>{alert.title}</h3>
                <p>{alert.detail}</p>
              </div>
              <button
                type="button"
                className={`btn ${alert.acknowledged ? '' : 'btn-primary'}`}
                onClick={() => toggleAcknowledge(alert.id)}
              >
                {alert.acknowledged ? 'Reviewed ✓' : 'Mark reviewed'}
              </button>
            </article>
          )
        })}
      </div>
    </>
  )
}
