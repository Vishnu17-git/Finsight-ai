import { findDashboardOverview } from './dashboard.repository.js'

export async function getDashboardOverview() {
  return findDashboardOverview()
}
