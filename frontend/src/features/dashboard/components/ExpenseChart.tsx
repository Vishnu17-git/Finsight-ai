import type { RevenueExpensePoint } from '../types/dashboard.types'
import { amountAsCents, percentOfMaximum } from './chart-utils'

interface ExpenseChartProps {
  points: RevenueExpensePoint[]
  currency: string
}

export function ExpenseChart({ points, currency }: ExpenseChartProps) {
  const maximum = points.reduce((current, point) => {
    const amount = amountAsCents(point.expenses)
    return amount > current ? amount : current
  }, 0n)

  return (
    <article className="panel trend-panel">
      <div className="panel-heading"><div><h2>Expenses</h2><p>Illustrative monthly expenses.</p></div><span className="demo-chart-label">DEMO</span></div>
      <div className="bar-chart" role="img" aria-label="Illustrative monthly expense bars">
        {points.map((point) => (
          <div className="bar-chart-row" key={point.month}>
            <span>{point.month}</span>
            <div className="bar-track"><span className="expense-bar" style={{ width: `${percentOfMaximum(point.expenses, maximum)}%` }} /></div>
            <strong>{currency === 'USD' ? '$' : `${currency} `}{point.expenses}</strong>
          </div>
        ))}
      </div>
    </article>
  )
}
