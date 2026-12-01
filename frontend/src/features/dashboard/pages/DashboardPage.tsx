import { Link } from 'react-router-dom'
import { PreviewBanner } from '../../../components/PreviewBanner'
import { WebImage } from '../../../components/WebImage'
import { AIInsightsCard } from '../components/AIInsightsCard'
import { ExpenseChart } from '../components/ExpenseChart'
import { FinancialSummaryCards } from '../components/FinancialSummaryCards'
import { RecentTransactions } from '../components/RecentTransactions'
import { RevenueChart } from '../components/RevenueChart'
import { RiskOverview } from '../components/RiskOverview'
import { useDashboard } from '../hooks/useDashboard'

const INTEL_THUMB_URL =
  'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80'

export function DashboardPage() {
  const { data, isDemo, isLoading } = useDashboard()

  return (
    <>
      <section className="welcome-row">
        <div>
          <div className="eyebrow">{isDemo ? 'PREVIEW WORKSPACE' : `AS OF ${data.asOf.toUpperCase()}`}</div>
          <h1>Financial overview</h1>
          <p className="subtitle">
            Monitor net worth, cash flow, portfolio exposure, and explainable risk signals.
          </p>
        </div>
        <span className="snapshot-label">
          {isDemo ? 'Illustrative snapshot' : `Updated ${data.asOf}`}
        </span>
      </section>

      {isDemo && <PreviewBanner />}
      {isLoading && (
        <p className="loading-note" role="status">
          Checking for connected dashboard data…
        </p>
      )}

      <FinancialSummaryCards summary={data.summary} currency={data.currency} />

      <section className="content-grid analytics-grid" aria-label="Revenue and expenses">
        <RevenueChart points={data.revenueExpense} currency={data.currency} />
        <ExpenseChart points={data.revenueExpense} currency={data.currency} />
      </section>

      <section className="content-grid lower-grid dashboard-details" aria-label="Risk and activity">
        <RecentTransactions transactions={data.transactions} currency={data.currency} />
        <div className="dashboard-side-panels">
          <RiskOverview risk={data.risk} />
          <AIInsightsCard insights={data.insights} />
        </div>
      </section>

      <section className="intel-strip" aria-label="Explore risk and reporting">
        <WebImage
          src={INTEL_THUMB_URL}
          alt="Financial analytics workspace"
          className="intel-thumb"
          fallbackLabel="AI"
        />
        <div className="intel-copy">
          <div className="eyebrow">INTELLIGENCE &amp; REPORTING</div>
          <h3>Inspect model explanations or export executive summaries</h3>
          <p>
            Review factor-level risk attribution, anomaly alerts, and downloadable board-ready
            financial reports from the sidebar modules.
          </p>
        </div>
        <div className="intel-actions">
          <Link to="/risk" className="btn">Risk &amp; insights</Link>
          <Link to="/reports" className="btn btn-primary">View reports</Link>
        </div>
      </section>
    </>
  )
}
