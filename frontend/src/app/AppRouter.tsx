import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AlertsPage } from '../features/alerts/pages/AlertsPage'
import { RequireAuth } from '../features/auth/components/RequireAuth'
import { ForgotPasswordPage } from '../features/auth/pages/ForgotPasswordPage'
import { LoginPage } from '../features/auth/pages/LoginPage'
import { ResetPasswordPage } from '../features/auth/pages/ResetPasswordPage'
import { SignupPage } from '../features/auth/pages/SignupPage'
import { DashboardPage } from '../features/dashboard/pages/DashboardPage'
import { PortfolioPage } from '../features/portfolio/pages/PortfolioPage'
import { ReportsPage } from '../features/reports/pages/ReportsPage'
import { RiskInsightsPage } from '../features/risk/pages/RiskInsightsPage'
import { TransactionsPage } from '../features/transactions/pages/TransactionsPage'
import { AppLayout } from '../layouts/AppLayout'
import { FeaturePlaceholderPage } from '../pages/FeaturePlaceholderPage'
import { OrganizationsPage } from '../features/organizations/pages/OrganizationsPage'
import { AccountsPage } from '../features/accounts/pages/AccountsPage'
import { AccountDetailsPage } from '../features/accounts/pages/AccountDetailsPage'

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="portfolio" element={<PortfolioPage />} />
            <Route path="transactions" element={<TransactionsPage />} />
            <Route path="risk" element={<RiskInsightsPage />} />
            <Route path="alerts" element={<AlertsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="organizations" element={<OrganizationsPage />} />
            <Route path="accounts" element={<AccountsPage />} />
            <Route path="accounts/:id" element={<AccountDetailsPage />} />
            <Route path="*" element={<FeaturePlaceholderPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
