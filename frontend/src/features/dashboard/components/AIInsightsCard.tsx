interface AIInsightsCardProps {
  insights: string[]
}

export function AIInsightsCard({ insights }: AIInsightsCardProps) {
  return (
    <article className="panel ai-insights-panel">
      <div className="panel-heading"><div><h2>AI insights</h2><p>Sample copy for the dashboard preview.</p></div><span className="demo-chart-label">DEMO</span></div>
      <ul className="ai-insights-list">
        {insights.map((insight) => <li key={insight}><span aria-hidden="true">✦</span>{insight}</li>)}
      </ul>
      <p className="ai-disclaimer">Illustrative insights only. No model inference or financial advice is connected.</p>
    </article>
  )
}
