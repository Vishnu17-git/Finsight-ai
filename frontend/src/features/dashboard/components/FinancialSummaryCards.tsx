import type { FinancialSummary } from '../types/dashboard.types'

interface FinancialSummaryCardsProps {
  summary: FinancialSummary
  currency: string
}

function symbolForCurrency(currency: string) {
  return currency === 'USD' ? '$' : `${currency} `
}

export function FinancialSummaryCards({ summary, currency }: FinancialSummaryCardsProps) {
  const symbol = symbolForCurrency(currency)
  const clampedScore = Math.max(0, Math.min(100, summary.healthScore))
  const circumference = 2 * Math.PI * 18
  const dashOffset = circumference - (clampedScore / 100) * circumference

  return (
    <section className="metric-grid" aria-label="Financial summary">
      <article className="metric-card featured-metric">
        <div className="metric-head">
          <span>Total assets</span>
          <span className="metric-symbol" aria-hidden="true">↗</span>
        </div>
        <div className="metric-value">{symbol}{summary.assets}</div>
        <div className="metric-foot">
          <span className="trend positive">↗ {summary.monthChange}</span>
          <span>vs. prior month (sample)</span>
        </div>
      </article>

      <article className="metric-card">
        <div className="metric-head">
          <span>Total liabilities</span>
          <span className="metric-symbol muted-symbol" aria-hidden="true">↘</span>
        </div>
        <div className="metric-value">{symbol}{summary.liabilities}</div>
        <div className="metric-foot">
          <span>Illustrative balance</span>
        </div>
      </article>

      <article className="metric-card">
        <div className="metric-head">
          <span>Net worth</span>
          <span className="metric-symbol" aria-hidden="true">◈</span>
        </div>
        <div className="metric-value">{symbol}{summary.netWorth}</div>
        <div className="metric-foot">
          <span>Assets minus liabilities</span>
        </div>
      </article>

      <article className="metric-card health-card">
        <div className="metric-head">
          <span>Financial health</span>
          <span className="health-status">Preview</span>
        </div>
        <div className="health-content">
          <div className="health-score">
            {summary.healthScore}
            <span>/100</span>
          </div>
          <div className="health-ring" aria-hidden="true">
            <svg viewBox="0 0 44 44">
              <circle className="ring-track" cx="22" cy="22" r="18" />
              <circle
                className="ring-progress"
                cx="22"
                cy="22"
                r="18"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <span>{clampedScore}%</span>
          </div>
        </div>
        <div className="metric-foot">
          <span>Illustrative composite score</span>
        </div>
      </article>
    </section>
  )
}
