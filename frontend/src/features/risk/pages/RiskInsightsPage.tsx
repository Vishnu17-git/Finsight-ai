import { PreviewBanner } from '../../../components/PreviewBanner'
import { WebImage } from '../../../components/WebImage'

const RISK_HERO_IMG =
  'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=900&q=80'

const riskFactors = [
  { factor: 'Sector concentration (Technology)', impact: 'Moderate', contribution: '+11 pts', detail: '32.4% sample weight vs. 25.0% target threshold.' },
  { factor: 'Liquidity & cash buffer', impact: 'Low', contribution: '+4 pts', detail: '8.0% Treasury cash reserve covers 5.2 months of sample outflows.' },
  { factor: 'Counterparty & fraud anomaly rate', impact: 'Low', contribution: '+6 pts', detail: 'No unverified high-velocity transfers detected in sample window.' },
  { factor: 'Interest rate duration sensitivity', impact: 'Low', contribution: '+7 pts', detail: 'Short-duration Treasury exposure limits yield-curve shock.' },
]

export function RiskInsightsPage() {
  return (
    <>
      <section className="welcome-row">
        <div>
          <div className="eyebrow">AI RISK &amp; EXPLAINABILITY</div>
          <h1>Risk &amp; insights</h1>
          <p className="subtitle">
            Factor-level attribution and model transparency from the FinSight intelligence engine.
          </p>
        </div>
        <span className="snapshot-label">Model v1.4 · Preview</span>
      </section>

      <PreviewBanner />

      <section className="feature-hero" aria-label="Risk model summary">
        <div>
          <div className="eyebrow">COMPOSITE RISK SCORE · 28 / 100 (LOW)</div>
          <h2 style={{ marginBottom: 8 }}>Explainable risk attribution</h2>
          <p className="subtitle">
            Every risk score is decomposed into auditable drivers. Model outputs are informational
            analytics and do not constitute validated financial or investment advice.
          </p>
        </div>
        <WebImage
          src={RISK_HERO_IMG}
          alt="Abstract security and data intelligence visualization"
          className="feature-hero-img"
          fallbackLabel="AI"
        />
      </section>

      <section className="content-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>Risk factor breakdown</h2>
              <p>Illustrative feature contributions to composite score.</p>
            </div>
            <span className="demo-chart-label">EXPLAINABLE</span>
          </div>

          <div className="data-table-wrap" style={{ marginTop: 14 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Risk driver</th>
                  <th>Level</th>
                  <th className="num">Contribution</th>
                </tr>
              </thead>
              <tbody>
                {riskFactors.map((item) => (
                  <tr key={item.factor}>
                    <td>
                      <strong>{item.factor}</strong>
                      <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>{item.detail}</div>
                    </td>
                    <td>
                      <span className={`badge ${item.impact === 'Moderate' ? 'badge-warning' : 'badge-positive'}`}>
                        {item.impact}
                      </span>
                    </td>
                    <td className="num"><strong>{item.contribution}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>Model governance</h2>
              <p>Transparency &amp; limitations</p>
            </div>
          </div>
          <ul className="ai-insights-list">
            <li><span aria-hidden="true">✦</span><span>Scores combine volatility, concentration, and anomaly heuristics.</span></li>
            <li><span aria-hidden="true">✦</span><span>Historical patterns do not guarantee future portfolio outcomes.</span></li>
            <li><span aria-hidden="true">✦</span><span>Connect verified institutional accounts to replace illustrative baselines.</span></li>
          </ul>
          <p className="ai-disclaimer">
            FinSight AI never executes automated trades or financial transactions without explicit user authorization.
          </p>
        </article>
      </section>
    </>
  )
}
