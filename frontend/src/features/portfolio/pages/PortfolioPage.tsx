import { useState } from 'react'
import { PreviewBanner } from '../../../components/PreviewBanner'
import { WebImage } from '../../../components/WebImage'

const PORTFOLIO_HERO_IMG =
  'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=900&q=80'

type AssetClass = 'All' | 'Equities' | 'Fixed Income' | 'ETFs' | 'Cash'

interface Holding {
  symbol: string
  name: string
  assetClass: Exclude<AssetClass, 'All'>
  allocationPct: string
  marketValue: string
  dayChange: string
  positive: boolean
}

const sampleHoldings: Holding[] = [
  { symbol: 'NSTR', name: 'Northstar Technologies', assetClass: 'Equities', allocationPct: '32.4%', marketValue: '$80,533.57', dayChange: '+1.84%', positive: true },
  { symbol: 'VTI', name: 'Total Market Core ETF', assetClass: 'ETFs', allocationPct: '24.6%', marketValue: '$61,145.86', dayChange: '+0.62%', positive: true },
  { symbol: 'USTB', name: 'US Treasury Short Bond', assetClass: 'Fixed Income', allocationPct: '22.0%', marketValue: '$54,683.29', dayChange: '+0.12%', positive: true },
  { symbol: 'ATLS', name: 'Atlas Clean Energy Fund', assetClass: 'Equities', allocationPct: '13.0%', marketValue: '$32,312.85', dayChange: '-0.48%', positive: false },
  { symbol: 'USD', name: 'Treasury Cash Reserve', assetClass: 'Cash', allocationPct: '8.0%', marketValue: '$19,884.83', dayChange: '0.00%', positive: true },
]

const assetClasses: AssetClass[] = ['All', 'Equities', 'Fixed Income', 'ETFs', 'Cash']

export function PortfolioPage() {
  const [selectedClass, setSelectedClass] = useState<AssetClass>('All')

  const filtered =
    selectedClass === 'All'
      ? sampleHoldings
      : sampleHoldings.filter((h) => h.assetClass === selectedClass)

  return (
    <>
      <section className="welcome-row">
        <div>
          <div className="eyebrow">PORTFOLIO MANAGEMENT</div>
          <h1>Holdings &amp; allocation</h1>
          <p className="subtitle">
            Inspect asset class weights, concentration, and illustrative position performance.
          </p>
        </div>
        <span className="snapshot-label">Currency: USD (ISO 4217)</span>
      </section>

      <PreviewBanner />

      <section className="feature-hero" aria-label="Portfolio overview">
        <div>
          <div className="eyebrow">ASSET MIX</div>
          <h2 style={{ marginBottom: 8 }}>Balanced growth allocation</h2>
          <p className="subtitle" style={{ marginBottom: 14 }}>
            Sample portfolio weighted toward broad-market equities and investment-grade fixed income
            with an 8.0% liquidity buffer.
          </p>
          <div className="pill-group" role="group" aria-label="Filter holdings by asset class">
            {assetClasses.map((cls) => (
              <button
                key={cls}
                type="button"
                className={`pill-btn ${selectedClass === cls ? 'active' : ''}`}
                onClick={() => setSelectedClass(cls)}
              >
                {cls}
              </button>
            ))}
          </div>
        </div>
        <WebImage
          src={PORTFOLIO_HERO_IMG}
          alt="Portfolio performance charts on a financial workstation"
          className="feature-hero-img"
          fallbackLabel="PF"
        />
      </section>

      <section className="content-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>Sample holdings</h2>
              <p>Showing {filtered.length} of {sampleHoldings.length} illustrative positions.</p>
            </div>
            <span className="demo-chart-label">DEMO</span>
          </div>

          <div className="data-table-wrap" style={{ marginTop: 14 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>Class</th>
                  <th className="num">Weight</th>
                  <th className="num">Market value</th>
                  <th className="num">1D change</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.symbol}>
                    <td>
                      <strong>{item.name}</strong>
                      <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>{item.symbol}</div>
                    </td>
                    <td><span className="badge badge-neutral">{item.assetClass}</span></td>
                    <td className="num">{item.allocationPct}</td>
                    <td className="num"><strong>{item.marketValue}</strong></td>
                    <td className={`num ${item.positive ? 'positive' : 'negative'}`}>
                      {item.dayChange}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>Target allocation</h2>
              <p>Illustrative distribution by class.</p>
            </div>
          </div>

          <div className="donut-wrap">
            <div className="donut-chart" role="img" aria-label="Illustrative asset allocation donut chart">
              <div className="donut-center">
                <strong className="tabular">$248.5K</strong>
                <span>Sample total</span>
              </div>
            </div>

            <div className="allocation-list">
              <div className="allocation-row">
                <span className="allocation-label"><i className="swatch" style={{ background: '#1d7fd6' }} />Equities</span>
                <strong className="tabular">45.4%</strong>
              </div>
              <div className="allocation-row">
                <span className="allocation-label"><i className="swatch" style={{ background: '#19a277' }} />ETFs</span>
                <strong className="tabular">24.6%</strong>
              </div>
              <div className="allocation-row">
                <span className="allocation-label"><i className="swatch" style={{ background: '#eb9f38' }} />Fixed Income</span>
                <strong className="tabular">22.0%</strong>
              </div>
              <div className="allocation-row">
                <span className="allocation-label"><i className="swatch" style={{ background: '#cad6e2' }} />Cash</span>
                <strong className="tabular">8.0%</strong>
              </div>
            </div>
          </div>
        </article>
      </section>
    </>
  )
}
