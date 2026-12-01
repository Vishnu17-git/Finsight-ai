import { dashboardOverviewSchema } from '../schemas/dashboard.schema'
import type { DashboardOverview } from '../types/dashboard.types'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api/v1'

export async function getDashboardOverview(signal: AbortSignal | undefined, accessToken: string): Promise<DashboardOverview> {
  const response = await fetch(`${apiBaseUrl}/dashboard/overview`, {
    signal,
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!response.ok) {
    throw new Error(`Dashboard request failed (${response.status}).`)
  }

  const payload: unknown = await response.json()
  const data = typeof payload === 'object' && payload !== null && 'data' in payload
    ? payload.data
    : payload

  return dashboardOverviewSchema.parse(data)
}
