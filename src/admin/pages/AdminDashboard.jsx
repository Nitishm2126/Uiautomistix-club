import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Sparkles,
  CheckCircle2,
  Megaphone,
  UserCog,
  Users,
  Link2,
  ArrowRight,
  ArrowUpRight,
  Loader2,
  AlertCircle,
  Trophy,
  RefreshCw,
  ExternalLink,
  Calendar,
  Clock,
  Image as ImageIcon,
  Award,
  Search,
  X,
  Database,
  ShieldCheck,
  HardDrive,
  Activity,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { getDashboardOverview } from '../../services/dashboardService'
import { isUpcomingActivity } from '../../services/activitiesService'

const DashboardCharts = lazy(() => import('../components/DashboardCharts'))
const TeamDistributionDonut = lazy(() =>
  import('../components/DashboardCharts').then((mod) => ({
    default: mod.TeamDistributionDonut,
  }))
)

function formatShortDate(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatSyncTime(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatCurrentDate() {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function formatAdminGreeting(email) {
  if (!email) return 'Welcome back'
  const local = String(email).split('@')[0] || ''
  const cleaned = local
    .replace(/[._-]+/g, ' ')
    .replace(/\d+/g, '')
    .trim()
  if (!cleaned) return 'Welcome back, Admin'
  const firstWord = cleaned.split(/\s+/)[0]
  const capitalized = firstWord.charAt(0).toUpperCase() + firstWord.slice(1).toLowerCase()
  return `Welcome back, ${capitalized}`
}

function formatSectionLabel(section) {
  if (section === 'office_bearers') return 'Office'
  if (section === 'magic') return 'MAGIC'
  if (section === 'scope') return 'SCOPE'
  return section || 'Team'
}

export default function AdminDashboard() {
  const { user, authorized } = useAuth()
  const navigate = useNavigate()

  const [overview, setOverview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  // Global search state
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [activeSearchIndex, setActiveSearchIndex] = useState(0)
  const searchContainerRef = useRef(null)
  const searchInputRef = useRef(null)

  const handleRefresh = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setRefreshing(true)
    const data = await getDashboardOverview()
    setOverview(data)
    setLoading(false)
    setRefreshing(false)
  }, [])

  useEffect(() => {
    let active = true
    async function init() {
      const data = await getDashboardOverview()
      if (!active) return
      setOverview(data)
      setLoading(false)
    }
    init()
    return () => {
      active = false
    }
  }, [])

  // Keyboard shortcut (Ctrl+K / Cmd+K or '/') to focus Global Search
  useEffect(() => {
    const handleGlobalKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
        setSearchOpen(true)
      } else if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault()
        searchInputRef.current?.focus()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', handleGlobalKey)
    return () => window.removeEventListener('keydown', handleGlobalKey)
  }, [])

  // Close search dropdown when clicking outside
  useEffect(() => {
    if (!searchOpen) return undefined
    const handleClickOutside = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setSearchOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [searchOpen])

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q || !overview?.searchItems) return []
    const terms = q.split(/\s+/).filter(Boolean)
    return overview.searchItems
      .filter((item) => terms.every((term) => item.keywords.includes(term)))
      .slice(0, 8)
  }, [searchQuery, overview])

  const handleSelectSearchItem = useCallback(
    (item) => {
      if (!item) return
      setSearchOpen(false)
      setSearchQuery('')
      navigate(item.to)
    },
    [navigate]
  )

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Escape') {
      setSearchOpen(false)
      searchInputRef.current?.blur()
      return
    }
    if (!searchResults.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveSearchIndex((prev) => (prev + 1) % searchResults.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveSearchIndex((prev) => (prev - 1 + searchResults.length) % searchResults.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const target = searchResults[activeSearchIndex] || searchResults[0]
      handleSelectSearchItem(target)
    }
  }

  const quickActions = [
    {
      label: 'Create Activity',
      to: '/admin/activities',
      state: { openCreate: true },
      icon: Sparkles,
      primary: true,
    },
    {
      label: 'Add Achievement',
      to: '/admin/achievements',
      state: { openCreate: true },
      icon: Award,
    },
    {
      label: 'Post Announcement',
      to: '/admin/announcements',
      state: { openCreate: true },
      icon: Megaphone,
    },
    {
      label: 'Add Team Member',
      to: '/admin/team',
      state: { openCreate: true },
      icon: UserCog,
    },
    {
      label: 'View Registrations',
      to: '/admin/club-registrations',
      icon: Users,
    },
  ]

  const quickModules = [
    {
      title: 'Activities & Programs',
      description: 'Timeline workshops, hackathons & sessions.',
      to: '/admin/activities',
      icon: Sparkles,
      metric: overview ? `${overview.activities.published}/${overview.activities.total} live` : '—',
    },
    {
      title: 'Achievements',
      description: 'Club wins, certificates & social highlights.',
      to: '/admin/achievements',
      icon: Award,
      metric: overview ? `${overview.achievements.total} recorded` : '—',
    },
    {
      title: 'Announcements',
      description: 'Homepage notices & member alerts.',
      to: '/admin/announcements',
      icon: Megaphone,
      metric: overview ? `${overview.announcements.active} active` : '—',
    },
    {
      title: 'Manage Team',
      description: 'Office Bearers, MAGIC & SCOPE roster.',
      to: '/admin/team',
      icon: UserCog,
      metric: overview ? `${overview.team.total} members` : '—',
    },
    {
      title: 'Global Recognition',
      description: 'UiPath Student Champions showcase.',
      to: '/admin/global-recognition',
      icon: Trophy,
      metric: overview ? `${overview.recognition.entryCount} entries` : '—',
    },
    {
      title: 'Club Registrations',
      description: 'Membership intake portal & status.',
      to: '/admin/club-registrations',
      icon: Users,
      metric: overview?.registrations.isOpen ? 'Open' : 'Unconfigured',
    },
    {
      title: 'Registration Link',
      description: 'Primary Join Us destination URL.',
      to: '/admin/registration-link',
      icon: Link2,
      metric: overview?.registrations.isOpen ? 'Linked' : 'Missing',
    },
  ]

  const systemHealth = overview?.systemHealth
  const dbHealthy = Boolean(systemHealth?.databaseConnected)
  const storageHealthy = Boolean(systemHealth?.storageReachable)

  return (
    <div className="space-y-6 pb-4">
      {/* 1. Editorial Command Header + Global Search */}
      <header className="admin-card rounded-xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 text-xs admin-text-muted mb-1.5">
              <span>{formatCurrentDate()}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    loading
                      ? 'bg-amber-400 animate-pulse'
                      : dbHealthy
                        ? 'bg-emerald-500'
                        : 'bg-red-500'
                  }`}
                />
                {loading
                  ? 'Syncing live data…'
                  : dbHealthy
                    ? `Live sync · ${formatSyncTime(overview?.fetchedAt)}`
                    : 'Partial sync error'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-[26px] font-bold admin-text tracking-tight font-heading leading-tight">
              {formatAdminGreeting(user?.email)}
            </h1>
            <p className="text-sm admin-text-muted mt-1">
              Sairam UiAutomistix Club operations, analytics, and publishing console.
            </p>
          </div>

          {/* Search + Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto">
            <div ref={searchContainerRef} className="relative flex-1 sm:w-72 md:w-80">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 admin-text-subtle pointer-events-none"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setSearchOpen(true)
                  setActiveSearchIndex(0)
                }}
                onFocus={() => setSearchOpen(true)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search activities, team, achievements…"
                aria-label="Global dashboard search"
                className="admin-input w-full rounded-lg pl-9 pr-14 py-2 text-base sm:text-sm"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('')
                    searchInputRef.current?.focus()
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded admin-text-muted hover:admin-text cursor-pointer"
                >
                  <X size={13} />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono admin-text-subtle border border-[var(--admin-border)] rounded absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  /
                </kbd>
              )}

              {/* Search Dropdown */}
              {searchOpen && searchQuery.trim() && (
                <div
                  role="listbox"
                  aria-label="Search results"
                  className="absolute left-0 right-0 top-full mt-1.5 z-40 admin-card rounded-xl shadow-2xl overflow-hidden max-h-80 overflow-y-auto"
                >
                  {searchResults.length === 0 ? (
                    <div className="px-4 py-5 text-center">
                      <p className="text-xs font-medium admin-text">No matching records</p>
                      <p className="text-[11px] admin-text-muted mt-0.5">
                        Try another keyword across activities, team, or achievements.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-[var(--admin-border)]">
                      {searchResults.map((item, idx) => (
                        <button
                          key={item.id}
                          type="button"
                          role="option"
                          aria-selected={idx === activeSearchIndex}
                          onClick={() => handleSelectSearchItem(item)}
                          onMouseEnter={() => setActiveSearchIndex(idx)}
                          className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                            idx === activeSearchIndex
                              ? 'bg-[#F05A42]/10'
                              : 'hover:bg-[var(--admin-surface-hover)]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#F05A42]">
                                {item.group}
                              </span>
                              <span className="text-[10px] admin-text-subtle">· {item.status}</span>
                            </div>
                            <p className="text-xs font-semibold admin-text truncate mt-0.5">
                              {item.title}
                            </p>
                            {item.subtitle && (
                              <p className="text-[11px] admin-text-muted truncate">
                                {item.subtitle}
                              </p>
                            )}
                          </div>
                          <ArrowRight size={13} className="admin-text-subtle shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleRefresh()}
              disabled={refreshing || loading}
              className="admin-btn-secondary px-3 py-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
              title="Refresh live Supabase data"
            >
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Quick Actions Bar */}
        <div className="mt-4 pt-4 border-t border-[var(--admin-border)] flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] admin-text-subtle mr-1">
            Quick Actions
          </span>
          {quickActions.map((action) => {
            const Icon = action.icon
            return (
              <Link
                key={action.label}
                to={action.to}
                state={action.state}
                className={
                  action.primary
                    ? 'admin-btn-primary px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5'
                    : 'admin-btn-secondary px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5'
                }
              >
                <Icon size={13} />
                <span>{action.label}</span>
              </Link>
            )
          })}
        </div>
      </header>

      {/* Partial fetch warning */}
      {overview?.error && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-500/10 border border-red-500/25 text-red-400 text-xs">
          <AlertCircle size={15} className="shrink-0 mt-0.5" />
          <span>Some live data could not be loaded: {overview.error}</span>
        </div>
      )}

      {/* 2. KPI Ledger */}
      <section aria-label="Key Metrics" className="admin-card rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-14">
            <Loader2 className="w-5 h-5 animate-spin text-[#F05A42]" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--admin-border)]">
            <Link
              to="/admin/activities"
              className="group p-5 hover:bg-[var(--admin-surface-hover)] transition-colors block"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] admin-text-muted">
                  Total Activities
                </span>
                <Sparkles size={15} className="text-[#F05A42]" />
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-3">
                <span className="text-3xl font-bold admin-text tabular-nums font-heading">
                  {overview?.activities.total ?? 0}
                </span>
                <span className="text-[11px] admin-text-muted font-medium">
                  {overview?.activities.yearSpan || '—'}
                </span>
              </div>
              <p className="mt-2 text-xs admin-text-muted">
                {overview?.activities.upcoming ?? 0} upcoming · {overview?.activities.withRegistration ?? 0}{' '}
                with registration
              </p>
            </Link>

            <Link
              to="/admin/activities"
              className="group p-5 hover:bg-[var(--admin-surface-hover)] transition-colors block"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] admin-text-muted">
                  Published Programs
                </span>
                <CheckCircle2 size={15} className="text-emerald-500" />
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-3">
                <span className="text-3xl font-bold admin-text tabular-nums font-heading">
                  {overview?.activities.published ?? 0}
                </span>
                <span className="text-[11px] font-semibold text-emerald-500 tabular-nums">
                  {overview?.activities.publishRate ?? 0}% live
                </span>
              </div>
              <div className="mt-3 h-1.5 w-full rounded-full overflow-hidden admin-progress-track">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${overview?.activities.publishRate ?? 0}%` }}
                />
              </div>
            </Link>

            <Link
              to="/admin/announcements"
              className="group p-5 hover:bg-[var(--admin-surface-hover)] transition-colors block"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] admin-text-muted">
                  Announcements
                </span>
                <Megaphone size={15} className="text-[#F05A42]" />
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-3">
                <span className="text-3xl font-bold admin-text tabular-nums font-heading">
                  {overview?.announcements.total ?? 0}
                </span>
                <span className="text-[11px] font-semibold text-[#F05A42] tabular-nums">
                  {overview?.announcements.active ?? 0} active
                </span>
              </div>
              <p className="mt-2 text-xs admin-text-muted">
                {overview?.announcements.inactive ?? 0} inactive notices archived
              </p>
            </Link>

            <Link
              to="/admin/team"
              className="group p-5 hover:bg-[var(--admin-surface-hover)] transition-colors block"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] admin-text-muted">
                  Team &amp; Achievements
                </span>
                <UserCog size={15} className="text-emerald-500" />
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-3">
                <span className="text-3xl font-bold admin-text tabular-nums font-heading">
                  {overview?.team.total ?? 0}
                </span>
                <span className="text-[11px] admin-text-muted tabular-nums">
                  {overview?.achievements.total ?? 0} achievements
                </span>
              </div>
              <p className="mt-2 text-xs admin-text-muted tabular-nums">
                {overview?.team.officeBearers ?? 0} Office · {overview?.team.magic ?? 0} MAGIC ·{' '}
                {overview?.team.scope ?? 0} SCOPE
              </p>
            </Link>
          </div>
        )}
      </section>

      {/* 3. Lazy-loaded Analytics Charts */}
      {!loading && (
        <Suspense
          fallback={
            <div className="admin-card rounded-xl p-6 flex items-center justify-center gap-2 text-xs admin-text-muted">
              <Loader2 size={14} className="animate-spin text-[#F05A42]" />
              <span>Loading analytics charts…</span>
            </div>
          }
        >
          <DashboardCharts
            activities={overview?.activities}
            achievements={overview?.achievements}
          />
        </Suspense>
      )}

      {/* 4. Asymmetric Operations Grid: Recent Updates + Achievements Overview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Recent Updates Feed (7 cols) */}
        <section className="xl:col-span-7 admin-card rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[var(--admin-border)]">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F05A42]">
                Live Activity Stream
              </p>
              <h2 className="text-base font-bold admin-text mt-0.5 font-heading">
                Recent Updates
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] admin-text-muted">
              <Activity size={13} className="text-[#F05A42]" />
              Latest {overview?.recentUpdates?.length ?? 0} changes
            </span>
          </div>

          {loading ? (
            <div className="py-10 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-[#F05A42]" />
            </div>
          ) : !overview?.recentUpdates?.length ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium admin-text">No records found yet</p>
              <p className="text-xs admin-text-muted mt-1">
                Updates across activities, achievements, team, and announcements appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--admin-border)] mt-1">
              {overview.recentUpdates.map((entry) => (
                <Link
                  key={entry.id}
                  to={entry.to}
                  className="py-3 flex items-center justify-between gap-3 group hover:bg-[var(--admin-surface-hover)] -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#F05A42]/10 text-[#F05A42]">
                        {entry.typeLabel}
                      </span>
                      <span className="text-xs font-semibold admin-text truncate group-hover:text-[#F05A42] transition-colors">
                        {entry.title}
                      </span>
                    </div>
                    <p className="text-[11px] admin-text-muted truncate mt-1">
                      {entry.subtitle}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                        entry.statusTone === 'success'
                          ? 'admin-badge-success'
                          : entry.statusTone === 'accent'
                            ? 'admin-badge-accent'
                            : 'admin-badge-neutral'
                      }`}
                    >
                      {entry.statusLabel}
                    </span>
                    <span className="hidden sm:inline text-[11px] admin-text-subtle tabular-nums">
                      {formatShortDate(entry.timestamp)}
                    </span>
                    <ArrowRight size={13} className="admin-text-subtle group-hover:text-[#F05A42]" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Achievements Overview (5 cols) */}
        <section className="xl:col-span-5 admin-card rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[var(--admin-border)]">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F05A42]">
                  Milestones
                </p>
                <h2 className="text-base font-bold admin-text mt-0.5 font-heading">
                  Achievements Overview
                </h2>
              </div>
              <Link
                to="/admin/achievements"
                className="text-xs font-semibold text-[#F05A42] hover:underline inline-flex items-center gap-1"
              >
                Manage <ArrowRight size={12} />
              </Link>
            </div>

            {overview?.achievements?.schemaMissing ? (
              <div className="mt-4 admin-well rounded-lg p-4 text-xs admin-text-muted">
                Run <code className="text-[#F05A42]">supabase/achievements_setup.sql</code> to
                enable achievements tracking.
              </div>
            ) : loading ? (
              <div className="py-10 flex items-center justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-[#F05A42]" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <div className="admin-well rounded-lg p-3">
                    <p className="text-[11px] admin-text-muted">Total Recorded</p>
                    <p className="text-xl font-bold admin-text tabular-nums mt-0.5 font-heading">
                      {overview?.achievements.total ?? 0}
                    </p>
                  </div>
                  <div className="admin-well rounded-lg p-3">
                    <p className="text-[11px] admin-text-muted">Publicly Visible</p>
                    <p className="text-xl font-bold text-emerald-500 tabular-nums mt-0.5 font-heading">
                      {overview?.achievements.published ?? 0}
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  {overview?.achievements.recent?.length ? (
                    overview.achievements.recent.map((ach) => {
                      const thumb = Array.isArray(ach.image_urls) ? ach.image_urls[0] : ''
                      return (
                        <Link
                          key={ach.id}
                          to="/admin/achievements"
                          className="admin-well rounded-lg p-2.5 flex items-center gap-3 hover:border-[#F05A42]/40 transition-colors"
                        >
                          <div className="w-12 h-12 rounded-md bg-[var(--admin-surface-subtle)] border border-[var(--admin-border)] flex items-center justify-center overflow-hidden shrink-0">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={ach.title}
                                className="w-full h-full object-contain"
                                loading="lazy"
                              />
                            ) : (
                              <Award size={16} className="text-[#F05A42]" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold admin-text truncate">{ach.title}</p>
                            <p className="text-[11px] admin-text-muted truncate mt-0.5">
                              {ach.achievement_year || '—'}
                              {ach.category ? ` · ${ach.category}` : ''}
                            </p>
                          </div>
                          <span
                            className={`text-[10px] font-medium px-2 py-0.5 rounded-full shrink-0 ${
                              ach.is_published ? 'admin-badge-success' : 'admin-badge-neutral'
                            }`}
                          >
                            {ach.is_published ? 'Live' : 'Draft'}
                          </span>
                        </Link>
                      )
                    })
                  ) : (
                    <div className="admin-well rounded-lg p-4 text-center text-xs admin-text-muted">
                      No achievements recorded yet.
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </section>
      </div>

      {/* 5. Membership Overview + Announcements & Recognition */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Membership Overview (5 cols) */}
        <section className="xl:col-span-5 admin-card rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[var(--admin-border)]">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F05A42]">
                Organization
              </p>
              <h2 className="text-base font-bold admin-text mt-0.5 font-heading">
                Membership Overview
              </h2>
            </div>
            <Link
              to="/admin/team"
              className="text-xs font-semibold text-[#F05A42] hover:underline inline-flex items-center gap-1"
            >
              Roster <ArrowRight size={12} />
            </Link>
          </div>

          {loading ? (
            <div className="py-10 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-[#F05A42]" />
            </div>
          ) : (
            <>
              <Suspense
                fallback={
                  <div className="py-6 text-center text-xs admin-text-muted">
                    Loading team breakdown…
                  </div>
                }
              >
                <TeamDistributionDonut
                  officeBearers={overview?.team.officeBearers ?? 0}
                  magic={overview?.team.magic ?? 0}
                  scope={overview?.team.scope ?? 0}
                  total={overview?.team.total ?? 0}
                />
              </Suspense>

              <div className="pt-2 border-t border-[var(--admin-border)] flex items-center justify-between text-xs">
                <span className="admin-text-muted">Active Directory Profiles</span>
                <span className="font-semibold text-emerald-500 tabular-nums">
                  {overview?.team.active ?? 0} / {overview?.team.total ?? 0} active
                </span>
              </div>

              {overview?.team.recent?.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] admin-text-subtle">
                    Recently Updated Members
                  </p>
                  {overview.team.recent.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between gap-2 text-xs py-1"
                    >
                      <span className="admin-text font-medium truncate">{member.name}</span>
                      <span className="text-[11px] admin-text-muted shrink-0">
                        {formatSectionLabel(member.section)} · {member.designation || member.role}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>

        {/* Announcements, Global Recognition & Upcoming Programs (7 cols) */}
        <section className="xl:col-span-7 space-y-5">
          {/* Upcoming & Recent Activities Snapshot */}
          <div className="admin-card rounded-xl p-5">
            <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[var(--admin-border)]">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F05A42]">
                  Program Pipeline
                </p>
                <h2 className="text-base font-bold admin-text mt-0.5 font-heading">
                  Recent &amp; Upcoming Activities
                </h2>
              </div>
              <Link
                to="/admin/activities"
                className="text-xs font-semibold text-[#F05A42] hover:underline inline-flex items-center gap-1"
              >
                All Activities <ArrowRight size={12} />
              </Link>
            </div>

            {loading ? (
              <div className="py-8 flex items-center justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-[#F05A42]" />
              </div>
            ) : !overview?.activities?.recent?.length ? (
              <div className="py-6 text-center text-xs admin-text-muted">
                No activities found yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3.5">
                {overview.activities.recent.map((act) => {
                  const thumb = Array.isArray(act.image_urls) ? act.image_urls[0] : ''
                  const upcoming = isUpcomingActivity(act)
                  return (
                    <Link
                      key={act.id}
                      to="/admin/activities"
                      className="admin-well rounded-lg p-3 flex items-start gap-3 hover:border-[#F05A42]/40 transition-colors"
                    >
                      <div className="w-11 h-11 rounded-md bg-[var(--admin-surface-subtle)] border border-[var(--admin-border)] flex items-center justify-center overflow-hidden shrink-0">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={act.title}
                            className="w-full h-full object-contain"
                            loading="lazy"
                          />
                        ) : (
                          <ImageIcon size={15} className="admin-text-subtle" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold admin-text truncate">{act.title}</p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] admin-text-muted">
                          <Calendar size={11} />
                          <span>{act.date_label || act.year || '—'}</span>
                          {upcoming && (
                            <span className="px-1.5 py-0.5 rounded bg-[#F05A42]/15 text-[#F05A42] text-[10px] font-semibold">
                              Upcoming
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </div>

          {/* Announcements & Global Recognition Split */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Announcements */}
            <div className="admin-card rounded-xl p-5">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--admin-border)]">
                <h2 className="text-sm font-bold admin-text font-heading">Announcements</h2>
                <Link
                  to="/admin/announcements"
                  className="text-xs font-semibold text-[#F05A42] hover:underline"
                >
                  Manage
                </Link>
              </div>
              <div className="mt-3 space-y-2.5">
                {overview?.announcements?.recent?.length ? (
                  overview.announcements.recent.map((ann) => (
                    <div key={ann.id} className="admin-well rounded-lg p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold admin-text truncate">{ann.title}</p>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full shrink-0 ${
                            ann.is_active ? 'admin-badge-success' : 'admin-badge-neutral'
                          }`}
                        >
                          {ann.is_active ? 'Active' : 'Off'}
                        </span>
                      </div>
                      <p className="text-[11px] admin-text-muted line-clamp-2 mt-1">
                        {ann.description}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs admin-text-muted py-4 text-center">No announcements yet.</p>
                )}
              </div>
            </div>

            {/* Global Recognition */}
            <div className="admin-card rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--admin-border)]">
                  <h2 className="text-sm font-bold admin-text font-heading">Global Recognition</h2>
                  <Link
                    to="/admin/global-recognition"
                    className="text-xs font-semibold text-[#F05A42] hover:underline"
                  >
                    Edit
                  </Link>
                </div>

                {overview?.recognition?.schemaMissing ? (
                  <p className="text-xs admin-text-muted mt-3">
                    Run <code className="text-[#F05A42]">recognition_setup.sql</code> to configure.
                  </p>
                ) : (
                  <div className="mt-3 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="admin-text-muted">Section Status</span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          overview?.recognition?.isPublished
                            ? 'admin-badge-success'
                            : 'admin-badge-neutral'
                        }`}
                      >
                        {overview?.recognition?.isPublished ? 'Published' : 'Hidden'}
                      </span>
                    </div>

                    {overview?.recognition?.currentChampion ? (
                      <div className="admin-well rounded-lg p-3">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#F05A42]">
                          Current Champion · {overview.recognition.currentChampion.academic_year}
                        </p>
                        <p className="text-sm font-bold admin-text mt-1">
                          {overview.recognition.currentChampion.student_name}
                        </p>
                        <p className="text-[11px] admin-text-muted mt-0.5">
                          {overview.recognition.entryCount} total year entries
                        </p>
                      </div>
                    ) : (
                      <div className="admin-well rounded-lg p-3 text-xs admin-text-muted">
                        {overview?.recognition?.entryCount ?? 0} recognition entries recorded.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Club Registration Status Mini Banner */}
              <div className="mt-4 pt-3 border-t border-[var(--admin-border)] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold admin-text">Club Intake Link</p>
                  <p className="text-[11px] admin-text-muted truncate">
                    {overview?.registrations.isOpen ? 'Configured & active' : 'Not configured'}
                  </p>
                </div>
                {overview?.registrations.url ? (
                  <a
                    href={overview.registrations.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="admin-btn-secondary px-2.5 py-1.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 shrink-0"
                  >
                    Open <ExternalLink size={11} />
                  </a>
                ) : (
                  <Link
                    to="/admin/registration-link"
                    className="admin-btn-secondary px-2.5 py-1.5 rounded-lg text-[11px] font-medium shrink-0"
                  >
                    Set URL
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 6. Quick Management Module Index */}
      <section className="admin-card rounded-xl p-5">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F05A42]">
              Navigation Directory
            </p>
            <h2 className="text-base font-bold admin-text mt-0.5 font-heading">
              All Management Modules
            </h2>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {quickModules.map((mod) => {
            const Icon = mod.icon
            return (
              <Link
                key={mod.to}
                to={mod.to}
                className="group admin-well rounded-xl p-3.5 hover:border-[#F05A42]/45 transition-all flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="w-8 h-8 rounded-lg bg-[#F05A42]/10 text-[#F05A42] flex items-center justify-center shrink-0">
                    <Icon size={15} />
                  </span>
                  <ArrowUpRight
                    size={14}
                    className="admin-text-subtle group-hover:text-[#F05A42] transition-colors"
                  />
                </div>
                <div>
                  <p className="text-xs font-bold admin-text group-hover:text-[#F05A42] transition-colors">
                    {mod.title}
                  </p>
                  <p className="text-[11px] admin-text-muted mt-0.5 line-clamp-1">
                    {mod.description}
                  </p>
                </div>
                <p className="text-[11px] font-medium admin-text-subtle tabular-nums pt-2 border-t border-[var(--admin-border)]">
                  {mod.metric}
                </p>
              </Link>
            )
          })}
        </div>
      </section>

      {/* 7. Verified System Status Footer */}
      <footer
        aria-label="System Status"
        className="admin-card rounded-xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs"
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <div className="inline-flex items-center gap-2">
            <Database size={13} className={dbHealthy ? 'text-emerald-500' : 'text-red-400'} />
            <span className="admin-text-muted">Supabase DB:</span>
            <span className="font-semibold admin-text tabular-nums">
              {loading
                ? 'Checking…'
                : dbHealthy
                  ? `Connected (${systemHealth?.databaseModulesOk ?? 0}/${systemHealth?.databaseModulesTotal ?? 6} modules)`
                  : 'Connection issue'}
            </span>
          </div>

          <div className="inline-flex items-center gap-2">
            <ShieldCheck size={13} className={authorized ? 'text-emerald-500' : 'text-amber-400'} />
            <span className="admin-text-muted">Auth:</span>
            <span className="font-semibold admin-text truncate max-w-[200px]">
              {authorized && user?.email ? `Verified (${user.email})` : 'Unverified'}
            </span>
          </div>

          <div className="inline-flex items-center gap-2">
            <HardDrive size={13} className={storageHealthy ? 'text-emerald-500' : 'text-amber-400'} />
            <span className="admin-text-muted">Storage:</span>
            <span className="font-semibold admin-text">
              {loading
                ? 'Checking…'
                : storageHealthy
                  ? systemHealth?.storageBucketCount !== null
                    ? `Available (${systemHealth.storageBucketCount} buckets visible)`
                    : 'Reachable'
                  : 'Unavailable'}
            </span>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 admin-text-subtle shrink-0 tabular-nums">
          <Clock size={12} />
          <span>Last sync: {formatSyncTime(overview?.fetchedAt)}</span>
        </div>
      </footer>
    </div>
  )
}
