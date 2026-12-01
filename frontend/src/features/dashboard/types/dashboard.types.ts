export interface FinancialSummary {
  assets: string
  liabilities: string
  netWorth: string
  monthChange: string
  healthScore: number
}

export interface RevenueExpensePoint {
  month: string
  revenue: string
  expenses: string
}

export interface DashboardTransaction {
  id: string
  name: string
  category: string
  occurredAt: string
  amount: string
  direction: 'in' | 'out'
}

export interface DashboardOverview {
  asOf: string
  currency: string
  summary: FinancialSummary
  revenueExpense: RevenueExpensePoint[]
  risk: { score: number; level: string; note: string }
  transactions: DashboardTransaction[]
  insights: string[]
}
