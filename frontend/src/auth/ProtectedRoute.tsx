import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './authContext'
import { FullPageSpinner } from '../components/ui/Feedback'

/** Blocks the app shell until the session is confirmed. */
export function ProtectedRoute() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <FullPageSpinner label="Checking your session…" />

  if (status === 'anonymous') {
    const redirect = `${location.pathname}${location.search}`
    return <Navigate to={`/login?redirect=${encodeURIComponent(redirect)}`} replace />
  }

  return <Outlet />
}

/** Keeps /login and /register out of reach once you are signed in. */
export function GuestOnlyRoute() {
  const { status } = useAuth()
  if (status === 'loading') return <FullPageSpinner label="Checking your session…" />
  if (status === 'authenticated') return <Navigate to="/dashboard" replace />
  return <Outlet />
}

/** Admin-only screens; non-admins are sent back to the dashboard. */
export function AdminRoute() {
  const { status, isAdmin } = useAuth()
  if (status === 'loading') return <FullPageSpinner label="Checking your session…" />
  if (!isAdmin) return <Navigate to="/dashboard" replace />
  return <Outlet />
}
