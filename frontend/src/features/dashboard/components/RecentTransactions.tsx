import { Link } from 'react-router-dom'
import type { DashboardTransaction } from '../types/dashboard.types'

interface RecentTransactionsProps {
  transactions: DashboardTransaction[]
  currency: string
}

export function RecentTransactions({ transactions, currency }: RecentTransactionsProps) {
  const symbol = currency === 'USD' ? '$' : `${currency} `

  return (
    <article className="panel">
      <div className="panel-heading">
        <div>
          <h2>Recent activity</h2>
          <p>Sample ledger entries for preview.</p>
        </div>
        <Link to="/transactions" className="text-link">
          View all <span aria-hidden="true">→</span>
        </Link>
      </div>

      <div className="transactions-table" role="table" aria-label="Recent transactions">
        <div className="table-header" role="row">
          <span role="columnheader">Description</span>
          <span role="columnheader">Date</span>
          <span role="columnheader">Amount</span>
        </div>

        {transactions.map((item) => {
          const isIncome = item.direction === 'in'
          return (
            <div className="transaction-row" role="row" key={item.id}>
              <div className="transaction-name" role="cell">
                <i className={`transaction-icon ${isIncome ? 'income-icon' : ''}`} aria-hidden="true">
                  {isIncome ? '↙' : '↗'}
                </i>
                <span>
                  <strong>{item.name}</strong>
                  <small>{item.category}</small>
                </span>
              </div>
              <span className="transaction-date tabular" role="cell">{item.occurredAt}</span>
              <span className={`amount ${isIncome ? 'positive' : ''}`} role="cell">
                {isIncome ? '+' : '-'}
                {symbol}
                {item.amount}
              </span>
            </div>
          )
        })}
      </div>
    </article>
  )
}
