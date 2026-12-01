import { Link, useLocation } from 'react-router-dom'

const descriptions: Record<string, string> = {
  '/portfolio': 'Portfolio management will organize holdings, allocation, and performance.',
  '/transactions': 'Transaction management will provide searchable, account-scoped activity.',
  '/risk': 'Risk and AI insights will explain model outputs and their limitations.',
  '/alerts': 'Risk alerts will collect important changes and let you review their status.',
  '/reports': 'Reports will provide exportable summaries from connected financial data.',
}

export function FeaturePlaceholderPage() {
  const { pathname } = useLocation()
  const title = pathname.slice(1).replaceAll('-', ' ').replace(/^./, (character) => character.toUpperCase())

  return (
    <section className="placeholder-page">
      <div className="eyebrow">FEATURE BLUEPRINT</div>
      <h1>{title || 'Page not found'}</h1>
      <p>{descriptions[pathname] ?? 'This route is not part of the current blueprint.'}</p>
      <Link className="placeholder-link" to="/dashboard">Return to overview <span aria-hidden="true">→</span></Link>
    </section>
  )
}
