import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import PublicWebsite from './pages/PublicWebsite'
import { AuthProvider, useAuth } from './admin/components/AuthProvider'

const AdminLayout = lazy(() => import('./admin/layouts/AdminLayout'))
const DashboardHome = lazy(() => import('./admin/pages/DashboardHome'))
const AdminAnnouncements = lazy(() => import('./admin/pages/AdminAnnouncements'))
const AdminEvents = lazy(() => import('./admin/pages/AdminEvents'))
const AdminMagicTeam = lazy(() => import('./admin/pages/AdminMagicTeam'))
const AdminScopeTeam = lazy(() => import('./admin/pages/AdminScopeTeam'))
const AdminJoinUs = lazy(() => import('./admin/pages/AdminJoinUs'))
const AdminContact = lazy(() => import('./admin/pages/AdminContact'))
const AdminLogin = lazy(() => import('./admin/pages/AdminLogin'))

function PageFallback() {
  return (
    <div className="min-h-[100dvh] bg-[#0A0A0A] flex items-center justify-center">
      <Loader2 className="w-7 h-7 text-[#F64124] animate-spin" aria-label="Loading" />
    </div>
  )
}

function ProtectedRoute() {
  const { session, loading } = useAuth()

  if (loading) {
    return <PageFallback />
  }

  if (!session) {
    return <Navigate to="/admin/login" replace />
  }

  return <Outlet />
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<PublicWebsite />} />
              <Route path="/admin/login" element={<AdminLogin />} />

              <Route path="/admin" element={<ProtectedRoute />}>
                <Route element={<AdminLayout />}>
                  <Route index element={<DashboardHome />} />
                  <Route path="announcements" element={<AdminAnnouncements />} />
                  <Route path="events" element={<AdminEvents />} />
                  <Route path="team/magic" element={<AdminMagicTeam />} />
                  <Route path="team/scope" element={<AdminScopeTeam />} />
                  <Route path="join-us" element={<AdminJoinUs />} />
                  <Route path="contact" element={<AdminContact />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  )
}

export default App
