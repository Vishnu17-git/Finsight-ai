import { useEffect, useState } from 'react'
import { getDashboardOverview } from '../api/dashboard.api'
import type { DashboardOverview } from '../types/dashboard.types'
import { useAuth } from '../../auth/context/useAuth'

const previewData: DashboardOverview = {
  asOf: 'October 28, 2024',
  currency: 'USD',
  summary: {
    assets: '248,560.40',
    liabilities: '42,180.00',
    netWorth: '206,380.40',
    monthChange: '+4.8%',
    healthScore: 82,
  },
  revenueExpense: [
    { month: 'May', revenue: '18,200.00', expenses: '12,800.00' },
    { month: 'Jun', revenue: '20,400.00', expenses: '13,600.00' },
    { month: 'Jul', revenue: '19,700.00', expenses: '14,100.00' },
    { month: 'Aug', revenue: '22,100.00', expenses: '13,900.00' },
    { month: 'Sep', revenue: '23,800.00', expenses: '14,800.00' },
    { month: 'Oct', revenue: '25,400.00', expenses: '15,200.00' },
  ],
  risk: {
    score: 28,
    level: 'Low',
    note: 'Technology exposure is slightly above the sample target range.',
  },
  transactions: [
    { id: 'demo-1', name: 'Northstar Technologies', category: 'Equity · Buy', occurredAt: 'Oct 28, 2024', amount: '2,450.00', direction: 'out' },
    { id: 'demo-2', name: 'Monthly dividend', category: 'Income · Dividend', occurredAt: 'Oct 27, 2024', amount: '184.32', direction: 'in' },
    { id: 'demo-3', name: 'Atlas Energy Fund', category: 'ETF · Sell', occurredAt: 'Oct 24, 2024', amount: '890.00', direction: 'out' },
  ],
  insights: [
    'Your sample portfolio shows a steady monthly trend.',
    'Review concentration across sectors as account data becomes available.',
  ],
}

export function useDashboard() {
  const { accessToken } = useAuth()
  const [data, setData] = useState(previewData)
  const [isDemo, setIsDemo] = useState(true)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()

    if (!accessToken) return () => controller.abort()

    getDashboardOverview(controller.signal, accessToken)
      .then((overview) => {
        setData(overview)
        setIsDemo(false)
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setData(previewData)
          setIsDemo(true)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [accessToken])

  return { data, isDemo, isLoading }
}
