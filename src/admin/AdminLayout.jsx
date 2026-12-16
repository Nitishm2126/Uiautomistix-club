import { useEffect, useState } from 'react'
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Sparkles,
  Megaphone,
  UserCog,
  Users,
  Link2,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Sun,
  Moon,
  Trophy,
  Award,
} from 'lucide-react'
import { signOut } from '../services/authService'
import { useAuth } from '../hooks/useAuth'
import { useAdminTheme } from './theme/useAdminTheme'

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [{ label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Content & Programs',
    items: [
      { label: 'Activities', to: '/admin/activities', icon: Sparkles },
      { label: 'Achievements', to: '/admin/achievements', icon: Award },
      { label: 'Announcements', to: '/admin/announcements', icon: Megaphone },
      { label: 'Manage Team', to: '/admin/team', icon: UserCog },
      { label: 'Global Recognition', to: '/admin/global-recognition', icon: Trophy },
    ],
  },
  {
    label: 'Membership',
    items: [
      { label: 'Club Registrations', to: '/admin/club-registrations', icon: Users },
      { label: 'Registration Link', to: '/admin/registration-link', icon: Link2 },
    ],
  },
]

function SidebarBody({ onNavigate, onLogout, userEmail, onCloseMobile, theme, onToggleTheme }) {
  const isLight = theme === 'light'
  const avatarInitial = (userEmail || 'A').trim().charAt(0).toUpperCase()

  return (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className="flex items-center justify-between gap-2 px-4 h-16 border-b border-[var(--admin-border)] flex-shrink-0">
        <Link
          to="/admin"
          onClick={onNavigate}
          className="flex items-center gap-2.5 min-w-0 rounded-lg py-1"
        >
          <div className="w-8 h-8 rounded-lg bg-white p-1 flex items-center justify-center flex-shrink-0 overflow-hidden border border-[var(--admin-border-strong)] shadow-xs">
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
            <p className="text-sm font-semibold text-[var(--admin-text)] truncate leading-tight">
              UiAutomistix
            </p>
            <p className="text-[11px] font-medium text-[var(--admin-text-muted)] truncate leading-tight">
              Admin Console
            </p>
          </div>
        </Link>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="lg:hidden w-8 h-8 rounded-lg border border-[var(--admin-border-strong)] text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-hover)] flex items-center justify-center transition-colors duration-150"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav aria-label="Admin navigation" className="flex-1 px-3 py-4 space-y-4 overflow-y-auto">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.11em] text-[var(--admin-text-muted)]">
              {group.label}
            </p>

            {group.items.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] transition-all duration-150 border ${
                      isActive
                        ? 'bg-[var(--admin-accent-soft)] text-[#F05A42] border-[var(--admin-accent-border)] font-semibold shadow-2xs'
                        : 'text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-hover)] border-transparent font-medium'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#F05A42]"
                        />
                      )}
                      <Icon
                        size={16}
                        strokeWidth={isActive ? 2.15 : 1.85}
                        className={
                          isActive
                            ? 'text-[#F05A42] flex-shrink-0'
                            : 'text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text)] transition-colors duration-150 flex-shrink-0'
                        }
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </>
                  )}
                </NavLink>
              )
            })}
          </div>
        ))}

        <div className="pt-2.5 border-t border-[var(--admin-divider)]">
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-medium text-[var(--admin-text-secondary)] hover:text-[#F05A42] hover:bg-[var(--admin-accent-soft)] border border-transparent transition-colors duration-150 text-left"
          >
            <LogOut size={16} strokeWidth={1.85} aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </nav>

      {/* Footer Controls & Identity */}
      <div className="p-3 border-t border-[var(--admin-border)] space-y-2 flex-shrink-0">
        {/* Theme Switcher */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${isLight ? 'dark' : 'light'} theme`}
          aria-pressed={isLight}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-[var(--admin-surface-subtle)] hover:bg-[var(--admin-surface-hover)] border border-[var(--admin-border)] text-[var(--admin-text)] transition-colors duration-150"
        >
          <span className="flex items-center gap-2 min-w-0">
            {isLight ? (
              <Sun size={14} className="text-[#F05A42] flex-shrink-0" aria-hidden="true" />
            ) : (
              <Moon size={14} className="text-[#F05A42] flex-shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{isLight ? 'Light Theme' : 'Dark Theme'}</span>
          </span>
          <span
            aria-hidden="true"
            className={`relative inline-flex h-4 w-7 flex-shrink-0 items-center rounded-full transition-colors duration-200 ${
              isLight ? 'bg-[#F05A42]' : 'bg-white/20'
            }`}
          >
            <span
              className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-xs transition-transform duration-200 ${
                isLight ? 'translate-x-3.5' : 'translate-x-0.5'
              }`}
            />
          </span>
        </button>

        {userEmail && (
          <div
            className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-[var(--admin-surface-subtle)] border border-[var(--admin-border)]"
            title={userEmail}
          >
            <span className="w-6 h-6 rounded-full bg-[var(--admin-accent-soft)] border border-[var(--admin-accent-border)] text-[#F05A42] text-[11px] font-semibold flex items-center justify-center flex-shrink-0">
              {avatarInitial}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium text-[var(--admin-text)] truncate leading-tight">
                {userEmail}
              </p>
              <p className="text-[10px] text-[var(--admin-text-muted)] leading-tight">
                Administrator
              </p>
            </div>
          </div>
        )}

        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onCloseMobile?.()}
          aria-label="View Public Website (opens in new tab)"
          className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] bg-[var(--admin-surface-subtle)] hover:bg-[var(--admin-surface-hover)] border border-[var(--admin-border)] transition-colors duration-150"
        >
          <span>View Public Website</span>
          <ExternalLink size={13} aria-hidden="true" />
        </a>
      </div>
    </div>
  )
}

export default function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()
  const { user } = useAuth()
  const { theme, toggleTheme } = useAdminTheme()

  useEffect(() => {
    if (!mobileOpen) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileOpen])

  const handleLogout = async () => {
    await signOut()
    navigate('/admin/login', { replace: true })
  }

  const isLight = theme === 'light'

  return (
    <div className="admin-shell min-h-[100dvh] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 flex-shrink-0 bg-[var(--admin-sidebar)] border-r border-[var(--admin-border)] sticky top-0 h-[100dvh] transition-colors duration-200">
        <SidebarBody
          onNavigate={() => {}}
          onLogout={handleLogout}
          userEmail={user?.email}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px] lg:hidden transition-opacity duration-200"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Sidebar Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[var(--admin-sidebar)] border-r border-[var(--admin-border)] transition-transform duration-200 ease-out lg:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Mobile admin sidebar"
      >
        <SidebarBody
          onNavigate={() => setMobileOpen(false)}
          onLogout={handleLogout}
          userEmail={user?.email}
          onCloseMobile={() => setMobileOpen(false)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Topbar */}
        <header className="lg:hidden h-14 px-4 border-b border-[var(--admin-border)] bg-[var(--admin-sidebar)] flex items-center justify-between gap-2 sticky top-0 z-30 transition-colors duration-200">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open sidebar"
            className="w-9 h-9 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface-subtle)] text-[var(--admin-text)] hover:bg-[var(--admin-surface-hover)] flex items-center justify-center transition-colors duration-150"
          >
            <Menu size={17} />
          </button>

          <span className="text-sm font-semibold text-[var(--admin-text)] truncate">
            UiAutomistix Admin
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${isLight ? 'dark' : 'light'} theme`}
              className="w-9 h-9 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface-subtle)] text-[var(--admin-text)] hover:bg-[var(--admin-surface-hover)] flex items-center justify-center transition-colors duration-150"
            >
              {isLight ? (
                <Sun size={16} className="text-[#F05A42]" />
              ) : (
                <Moon size={16} className="text-[#F05A42]" />
              )}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Logout"
              className="w-9 h-9 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface-subtle)] text-[var(--admin-text-secondary)] hover:text-[#F05A42] flex items-center justify-center transition-colors duration-150"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:px-8 lg:py-7 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
