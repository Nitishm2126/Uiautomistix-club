import { useState } from 'react'
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Calendar,
  ClipboardList,
  Megaphone,
  UserCog,
  Users,
  Link2,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react'
import { signOut } from '../services/authService'
import { useAuth } from '../hooks/useAuth'

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Events', to: '/admin/events', icon: Calendar },
  { label: 'Event Registrations', to: '/admin/event-registrations', icon: ClipboardList },
  { label: 'Announcements', to: '/admin/announcements', icon: Megaphone },
  { label: 'Manage Team', to: '/admin/team', icon: UserCog },
  { label: 'Club Registrations', to: '/admin/club-registrations', icon: Users },
  { label: 'Registration Link', to: '/admin/registration-link', icon: Link2 },
]

function SidebarBody({ onNavigate, onLogout, userEmail, onCloseMobile }) {
  return (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className="flex items-center justify-between gap-2 px-4 h-16 border-b border-white/[0.08] flex-shrink-0">
        <Link
          to="/admin"
          onClick={onNavigate}
          className="flex items-center gap-2.5 min-w-0"
        >
          <div className="w-8 h-8 rounded-lg bg-white p-0.5 flex items-center justify-center flex-shrink-0 overflow-hidden">
            <img
              src="/assets/logo/logo.png"
              alt="Sairam UiAutomistix Club"
              className="w-full h-full object-contain"
              onError={(e) => {
                if (!e.currentTarget.dataset.fallbackTried) {
                  e.currentTarget.dataset.fallbackTried = 'true'
                  e.currentTarget.src = '/assets/logo/logo.jpg'
                }
              }}
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
              UiAutomistix
            </p>
            <p className="text-[11px] text-white/50 truncate leading-tight">
              Admin Panel
            </p>
          </div>
        </Link>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="lg:hidden w-8 h-8 rounded-lg border border-white/10 text-white/70 hover:text-white flex items-center justify-center"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav aria-label="Admin navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#F05A42]/15 text-[#F05A42] border border-[#F05A42]/35'
                    : 'text-white/70 hover:text-white hover:bg-white/[0.04] border border-transparent'
                }`
              }
            >
              <Icon size={16} strokeWidth={1.9} aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          )
        })}

        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-white/70 hover:text-[#F05A42] hover:bg-[#F05A42]/10 border border-transparent transition-colors text-left mt-2"
        >
          <LogOut size={16} strokeWidth={1.9} aria-hidden="true" />
          <span>Logout</span>
        </button>
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-white/[0.08] space-y-2 flex-shrink-0">
        {userEmail && (
          <p className="px-2 text-xs text-white/45 truncate" title={userEmail}>
            {userEmail}
          </p>
        )}
        <Link
          to="/"
          className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium text-white/65 hover:text-white bg-white/[0.03] border border-white/[0.08] transition-colors"
        >
          <span>View Public Website</span>
          <ExternalLink size={13} aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}

export default function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()
  const { user } = useAuth()

  const handleLogout = async () => {
    await signOut()
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="admin-shell min-h-[100dvh] bg-[#0A0A0A] text-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 flex-shrink-0 bg-[#0E0E0E] border-r border-white/[0.08] sticky top-0 h-[100dvh]">
        <SidebarBody
          onNavigate={() => {}}
          onLogout={handleLogout}
          userEmail={user?.email}
        />
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/75 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Sidebar Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0E0E0E] border-r border-white/[0.08] transition-transform duration-200 lg:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Mobile admin sidebar"
      >
        <SidebarBody
          onNavigate={() => setMobileOpen(false)}
          onLogout={handleLogout}
          userEmail={user?.email}
          onCloseMobile={() => setMobileOpen(false)}
        />
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Topbar */}
        <header className="lg:hidden h-14 px-4 border-b border-white/[0.08] bg-[#0E0E0E] flex items-center justify-between gap-3 sticky top-0 z-30">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open sidebar"
            className="w-9 h-9 rounded-lg border border-white/10 bg-white/[0.04] text-white flex items-center justify-center"
          >
            <Menu size={17} />
          </button>
          <span className="text-sm font-semibold text-white truncate" style={{ fontFamily: 'var(--font-heading)' }}>
            UiAutomistix Admin
          </span>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Logout"
            className="w-9 h-9 rounded-lg border border-white/10 bg-white/[0.04] text-white/80 hover:text-[#F05A42] flex items-center justify-center"
          >
            <LogOut size={16} />
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
