import type { DashboardOverview } from '../types/dashboard.types'

interface RiskOverviewProps {
  risk: DashboardOverview['risk']
}

export function RiskOverview({ risk }: RiskOverviewProps) {
  return (
    <article className="panel insight-panel">
      <div className="panel-heading"><div><h2>Risk overview</h2><p>Preview of portfolio exposure.</p></div><span className="risk-badge">{risk.level} · demo</span></div>
      <div className="risk-meter">
        <div className="risk-meter-top"><strong>Sample risk score</strong><span>{risk.score} <small>/ 100</small></span></div>
        <div className="meter-track"><span style={{ width: `${risk.score}%` }} /></div>
        <div className="meter-labels"><span>Lower</span><span>Moderate</span><span>Higher</span></div>
      </div>
      <div className="insight-note"><span className="insight-star" aria-hidden="true">✦</span><p>{risk.note}</p></div>
    </article>
  )
}
