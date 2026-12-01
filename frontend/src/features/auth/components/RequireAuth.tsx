import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export function RequireAuth() {
  const { accessToken, isCheckingSession } = useAuth()
  const location = useLocation()

  if (isCheckingSession) {
    return <main className="auth-loading" role="status">Checking your session…</main>
  }
  if (!accessToken) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}
