import type { RequestHandler } from 'express'
import { getDashboardOverview } from './dashboard.service.js'

export const getOverview: RequestHandler = async (_request, response) => {
  const overview = await getDashboardOverview()

  if (!overview) {
    response.status(503).json({
      success: false,
      error: {
        code: 'DASHBOARD_DATA_UNAVAILABLE',
        message: 'Dashboard data is not configured yet.',
      },
    })
    return
  }

  response.json({ success: true, data: overview })
}
