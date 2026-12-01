import { useState } from 'react'
import type { RevenueExpensePoint } from '../types/dashboard.types'
import { amountAsCents } from './chart-utils'

interface RevenueChartProps {
  points: RevenueExpensePoint[]
  currency: string
}

export function RevenueChart({ points, currency }: RevenueChartProps) {
  const [period, setPeriod] = useState<'3M' | '6M'>('6M')
  const visiblePoints = period === '3M' ? points.slice(-3) : points
  const symbol = currency === 'USD' ? '$' : `${currency} `

  const values = visiblePoints.map((p) => Number(amountAsCents(p.revenue)) / 100)
  const maxVal = Math.max(...values, 1)
  const minVal = Math.min(...values, 0) * 0.7
  const range = Math.max(maxVal - minVal, 1)

  const width = 460
  const height = 160
  const padX = 12
  const padY = 14

  const coords = visiblePoints.map((point, index) => {
    const x =
      visiblePoints.length === 1
        ? width / 2
        : padX + (index / (visiblePoints.length - 1)) * (width - padX * 2)
    const val = values[index]
    const y = padY + ((maxVal - val) / range) * (height - padY * 2)
    return { x, y, point, val }
  })

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ')
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x} ${height} L ${coords[0].x} ${height} Z`
      : ''

  const latest = visiblePoints[visiblePoints.length - 1]

  return (
    <article className="panel trend-panel">
      <div className="panel-heading">
        <div>
          <h2>Revenue trajectory</h2>
          <p>
            Latest month:{' '}
            <strong className="tabular">
              {symbol}
              {latest?.revenue ?? '0.00'}
            </strong>{' '}
            (illustrative)
          </p>
        </div>
        <div className="period-tabs" role="group" aria-label="Revenue chart timeframe">
          <button
            type="button"
            className={period === '3M' ? 'selected' : ''}
            onClick={() => setPeriod('3M')}
          >
            3M
          </button>
          <button
            type="button"
            className={period === '6M' ? 'selected' : ''}
            onClick={() => setPeriod('6M')}
          >
            6M
          </button>
        </div>
      </div>

      <div className="svg-chart-wrap" role="img" aria-label="Illustrative monthly revenue trajectory">
        <svg className="svg-chart" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
          <defs>
            <linearGradient id="rev-area-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1d7fd6" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#1d7fd6" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {[0.2, 0.5, 0.8].map((ratio) => (
            <line
              key={ratio}
              className="svg-gridline"
              x1={0}
              x2={width}
              y1={height * ratio}
              y2={height * ratio}
            />
          ))}

          {areaPath && <path d={areaPath} fill="url(#rev-area-grad)" />}
          {linePath && (
            <path d={linePath} fill="none" stroke="#1d7fd6" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
          )}

          {coords.map((c) => (
            <circle
              key={c.point.month}
              cx={c.x}
              cy={c.y}
              r="4"
              fill="#ffffff"
              stroke="#1d7fd6"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>

        <div className="svg-x-labels">
          {visiblePoints.map((p) => (
            <span key={p.month}>{p.month}</span>
          ))}
        </div>
      </div>

      <div className="chart-legend">
        <span>
          <i className="legend-dot blue" aria-hidden="true" /> Monthly revenue
        </span>
        <span className="demo-chart-label">DEMO</span>
      </div>
    </article>
  )
}
