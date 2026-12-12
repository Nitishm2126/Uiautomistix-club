import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import PublicWebsite from './pages/PublicWebsite'

const AdminAuthBoundary = lazy(() => import('./admin/AdminAuthBoundary'))
const ProtectedAdminRoute = lazy(() =>
  import('./admin/AdminAuthBoundary').then((m) => ({ default: m.ProtectedAdminRoute }))
)
const AdminLayout = lazy(() => import('./admin/AdminLayout'))
const AdminLogin = lazy(() => import('./admin/pages/AdminLogin'))
const AdminDashboard = lazy(() => import('./admin/pages/AdminDashboard'))
const AdminEvents = lazy(() => import('./admin/pages/AdminEvents'))
const AdminActivities = lazy(() => import('./admin/pages/AdminActivities'))
const AdminEventRegistrations = lazy(() => import('./admin/pages/AdminEventRegistrations'))
const AdminAnnouncements = lazy(() => import('./admin/pages/AdminAnnouncements'))
const AdminTeam = lazy(() => import('./admin/pages/AdminTeam'))
const AdminClubRegistrations = lazy(() => import('./admin/pages/AdminClubRegistrations'))
const AdminRegistrationLink = lazy(() => import('./admin/pages/AdminRegistrationLink'))
const AdminGlobalRecognition = lazy(() => import('./admin/pages/AdminGlobalRecognition'))

function RouteFallback() {
  return (
    <div className="min-h-[100dvh] bg-[#0A0A0A] flex items-center justify-center">
      <Loader2 className="w-7 h-7 text-[#F05A42] animate-spin" aria-label="Loading" />
    </div>
  )
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<PublicWebsite />} />

            <Route element={<AdminAuthBoundary />}>
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin" element={<ProtectedAdminRoute />}>
                <Route element={<AdminLayout />}>
                  <Route index element={<AdminDashboard />} />
                  <Route path="events" element={<AdminEvents />} />
                  <Route path="activities" element={<AdminActivities />} />
                  <Route path="event-registrations" element={<AdminEventRegistrations />} />
                  <Route path="announcements" element={<AdminAnnouncements />} />
                  <Route path="team" element={<AdminTeam />} />
                  <Route path="global-recognition" element={<AdminGlobalRecognition />} />
                  <Route path="club-registrations" element={<AdminClubRegistrations />} />
                  <Route path="registration-link" element={<AdminRegistrationLink />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </MotionConfig>
  )
}

export default App
