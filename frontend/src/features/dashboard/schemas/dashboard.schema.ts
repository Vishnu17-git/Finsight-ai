import { z } from 'zod'
import type { DashboardOverview } from '../types/dashboard.types'

const moneySchema = z.string().regex(/^\d+(,\d{3})*(\.\d{2})$/)

export const dashboardOverviewSchema: z.ZodType<DashboardOverview> = z.object({
  asOf: z.string(),
  currency: z.string().length(3),
  summary: z.object({
    assets: moneySchema,
    liabilities: moneySchema,
    netWorth: moneySchema,
    monthChange: z.string(),
    healthScore: z.number().int().min(0).max(100),
  }),
  revenueExpense: z.array(z.object({
    month: z.string(),
    revenue: moneySchema,
    expenses: moneySchema,
  })),
  risk: z.object({ score: z.number().int().min(0).max(100), level: z.string(), note: z.string() }),
  transactions: z.array(z.object({
    id: z.string(),
    name: z.string(),
    category: z.string(),
    occurredAt: z.string(),
    amount: moneySchema,
    direction: z.enum(['in', 'out']),
  })),
  insights: z.array(z.string()),
})
