import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useTheme } from '../lib/theme'
import LogoMark from './LogoMark'

export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth()
  const { isDark } = useTheme()

  if (isLoading) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 bg-[var(--bg-app)] text-[var(--text-secondary)]">
        <LogoMark size={36} variant="icon" dark={isDark} />
        <p className="text-[13px] font-medium">Loading SarojAstra AI...</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

export function GuestRoute() {
  const { isAuthenticated, isLoading } = useAuth()
  const { isDark } = useTheme()

  if (isLoading) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 bg-[var(--bg-app)] text-[var(--text-secondary)]">
        <LogoMark size={36} variant="icon" dark={isDark} />
        <p className="text-[13px] font-medium">Loading SarojAstra AI...</p>
      </div>
    )
  }

  if (isAuthenticated) {
    return <Navigate to="/app" replace />
  }

  return <Outlet />
}
