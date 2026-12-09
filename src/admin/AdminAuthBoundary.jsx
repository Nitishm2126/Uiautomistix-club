import { Suspense } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { AuthProvider } from '../context/AuthProvider'
import { useAuth } from '../hooks/useAuth'
import { AdminThemeProvider } from './theme/AdminThemeContext'

export function AdminFallback() {
  return (
    <div className="admin-shell min-h-[100dvh] flex items-center justify-center">
      <Loader2 className="w-7 h-7 text-[#F05A42] animate-spin" aria-label="Loading" />
    </div>
  )
}

export function ProtectedAdminRoute() {
  const { session, authorized, loading } = useAuth()

  if (loading) {
    return <AdminFallback />
  }

  if (!session || !authorized) {
    return <Navigate to="/admin/login" replace />
  }

  return <Outlet />
}

export default function AdminAuthBoundary() {
  return (
    <AdminThemeProvider>
      <AuthProvider>
        <Suspense fallback={<AdminFallback />}>
          <Outlet />
        </Suspense>
      </AuthProvider>
    </AdminThemeProvider>
  )
}
