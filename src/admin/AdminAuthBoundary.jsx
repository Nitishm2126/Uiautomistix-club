import { Suspense } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { AuthProvider } from '../context/AuthProvider'
import { useAuth } from '../hooks/useAuth'

export function AdminFallback() {
  return (
    <div className="min-h-[100dvh] bg-[#0A0A0A] flex items-center justify-center">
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
    <AuthProvider>
      <Suspense fallback={<AdminFallback />}>
        <Outlet />
      </Suspense>
    </AuthProvider>
  )
}
