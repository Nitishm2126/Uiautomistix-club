import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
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
  Plus,
  Calendar,
  Clock,
  Image as ImageIcon,
  Award,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { getDashboardOverview } from '../../services/dashboardService'
import { isUpcomingActivity } from '../../services/activitiesService'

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
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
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
  const { user } = useAuth()
  const [overview, setOverview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setRefreshing(true)
    const data = await getDashboardOverview()
    setOverview(data)
    setLoading(false)
    setRefreshing(false)
  }, [])

  // Initial load without synchronous setState in effect body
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

  // Revalidate when administrator returns to tab (prevents stale data without polling)
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        handleRefresh({ silent: true })
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [handleRefresh])

  const act = overview?.activities || {
    total: 0,
    published: 0,
    draft: 0,
    upcoming: 0,
    withRegistration: 0,
    publishRate: 0,
    yearSpan: '—',
    recent: [],
  }
  const ann = overview?.announcements || {
    total: 0,
    active: 0,
    inactive: 0,
    activeRate: 0,
    recent: [],
  }
  const team = overview?.team || {
    total: 0,
    active: 0,
    officeBearers: 0,
    magic: 0,
    scope: 0,
    recent: [],
  }
  const reg = overview?.registrations || { isOpen: false, url: '', updatedAt: null }
  const rec = overview?.recognition || {
    schemaMissing: false,
    isPublished: false,
    heading: 'Global Recognition',
    entryCount: 0,
    currentChampion: null,
  }
  const ach = overview?.achievements || { schemaMissing: false, total: 0, published: 0 }

  const kpiColumns = [
    {
      index: '01',
      label: 'Total Activities',
      value: act.total,
      badge: act.yearSpan !== '—' ? act.yearSpan : 'Archive',
      meta: `${act.upcoming} upcoming · ${act.draft} draft`,
      percent: act.total > 0 ? act.publishRate : 0,
      barColor: 'bg-[#F05A42]',
      to: '/admin/activities',
      icon: Sparkles,
    },
    {
      index: '02',
      label: 'Published Activities',
      value: act.published,
      badge: `${act.publishRate}% live`,
      meta:
        act.withRegistration > 0
          ? `${act.withRegistration} registration open`
          : 'Visible on timeline',
      percent: act.publishRate,
      barColor: 'bg-emerald-500',
      to: '/admin/activities',
      icon: CheckCircle2,
    },
    {
      index: '03',
      label: 'Total Announcements',
      value: ann.total,
      badge: `${ann.active} active`,
      meta: `${ann.active} active · ${ann.inactive} inactive`,
      percent: ann.activeRate,
      barColor: 'bg-emerald-500',
      to: '/admin/announcements',
      icon: Megaphone,
    },
    {
      index: '04',
      label: 'Team Members',
      value: team.total,
      badge: `${team.active} active`,
      meta: `${team.officeBearers} Office · ${team.magic} MAGIC · ${team.scope} SCOPE`,
      percent: team.total > 0 ? Math.round((team.active / team.total) * 100) : 0,
      barColor: 'bg-[#F05A42]',
      to: '/admin/team',
      icon: UserCog,
    },
  ]

  const quickShortcuts = [
    {
      num: '01',
      label: 'Activities',
      description: 'Workshops, events, posters & registration URLs',
      badge: `${act.total} ${act.total === 1 ? 'item' : 'items'}`,
      to: '/admin/activities',
      icon: Sparkles,
    },
    {
      num: '02',
      label: 'Achievements',
      description: 'Competition wins, galleries & social links',
      badge: `${ach.published} live`,
      to: '/admin/achievements',
      icon: Award,
    },
    {
      num: '03',
      label: 'Announcements',
      description: 'Publish and toggle homepage banner notices',
      badge: `${ann.active} active`,
      to: '/admin/announcements',
      icon: Megaphone,
    },
    {
      num: '04',
      label: 'Manage Team',
      description: 'Office Bearers, MAGIC & SCOPE faculty roster',
      badge: `${team.total} members`,
      to: '/admin/team',
      icon: UserCog,
    },
    {
      num: '05',
      label: 'Global Recognition',
      description: 'Global Stage heading, champions & poster',
      badge: rec.isPublished ? 'Published' : 'Hidden',
      to: '/admin/global-recognition',
      icon: Trophy,
    },
    {
      num: '06',
      label: 'Club Registrations',
      description: 'Control public Join Us membership intake',
      badge: reg.isOpen ? 'Open' : 'Paused',
      badgeAccent: reg.isOpen ? 'success' : 'neutral',
      to: '/admin/club-registrations',
      icon: Users,
    },
    {
      num: '07',
      label: 'Registration Link',
      description: 'External form URL for club applications',
      badge: reg.isOpen ? 'Configured' : 'Unset',
      to: '/admin/registration-link',
      icon: Link2,
    },
  ]

  const teamBreakdown = [
    { label: 'Office Bearers', count: team.officeBearers },
    { label: 'MAGIC Team', count: team.magic },
    { label: 'SCOPE Faculty', count: team.scope },
  ]

  return (
    <div className="space-y-6">
      {/* Editorial Command Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--admin-border)]">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F05A42]">
              {formatCurrentDate()}
            </span>
            {!loading && overview?.fetchedAt && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium admin-badge-neutral tabular-nums">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 status-dot-pulse" aria-hidden="true" />
                Live Sync · {formatSyncTime(overview.fetchedAt)}
              </span>
            )}
          </div>
          <h1 className="truncate">{formatAdminGreeting(user?.email)}</h1>
          <p className="text-xs sm:text-sm text-[var(--admin-text-secondary)]">
            Sairam UiAutomistix Club operational overview across programs, honors, directory, and intake.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start md:self-auto flex-shrink-0">
          <button
            type="button"
            onClick={() => handleRefresh()}
            disabled={loading || refreshing}
            className="admin-btn-secondary px-3.5 py-2 text-xs sm:text-sm disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={refreshing ? 'animate-spin text-[#F05A42]' : 'text-[var(--admin-text-secondary)]'}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>

          <Link
            to="/admin/activities"
            className="admin-btn-primary px-4 py-2 text-xs sm:text-sm"
          >
            <Plus size={15} aria-hidden="true" />
            <span>Manage Activities</span>
          </Link>
        </div>
      </header>

      {/* Partial or Full Fetch Error */}
      {overview?.error && (
        <div role="alert" className="p-3.5 flex items-start gap-2.5 text-sm admin-alert-error">
          <AlertCircle size={16} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{overview.error}</span>
        </div>
      )}

      {/* Row 1: Unified 4-Column Architectural KPI Ledger */}
      <section aria-label="Key performance metrics">
        {loading ? (
          <div className="admin-card overflow-hidden grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--admin-border)]" aria-busy="true">
            {[0, 1, 2, 3].map((slot) => (
              <div key={slot} className="p-5 h-[144px] flex items-center justify-center">
                <Loader2 size={18} className="animate-spin text-[#F05A42]/75" />
              </div>
            ))}
          </div>
        ) : (
          <div className="admin-card overflow-hidden grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--admin-border)]">
            {kpiColumns.map((col) => {
              const Icon = col.icon
              return (
                <Link
                  key={col.label}
                  to={col.to}
                  className="group relative p-5 flex flex-col justify-between gap-4 hover:bg-[var(--admin-surface-hover)]/45 transition-colors duration-150"
                >
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-0 right-0 h-[2px] bg-[#F05A42] opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--admin-text-muted)]">
                      {col.index} · {col.label}
                    </span>
                    <Icon
                      size={15}
                      strokeWidth={1.9}
                      className="text-[var(--admin-text-muted)] group-hover:text-[#F05A42] transition-colors flex-shrink-0"
                      aria-hidden="true"
                    />
                  </div>

                  <div className="flex items-baseline justify-between gap-3">
                    <p
                      className="text-[2.25rem] font-bold leading-none text-[var(--admin-text)] tabular-nums tracking-tight"
                      style={{ fontFamily: 'var(--font-heading)' }}
                    >
                      {col.value}
                    </p>
                    <span className="px-2 py-0.5 rounded text-[11px] font-medium admin-badge-neutral tabular-nums">
                      {col.badge}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="h-1 w-full rounded-full bg-[var(--admin-border)] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${col.barColor}`}
                        style={{ width: `${Math.min(100, Math.max(0, col.percent))}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--admin-text-muted)]">
                      <span className="truncate">{col.meta}</span>
                      <ArrowUpRight
                        size={13}
                        className="opacity-0 group-hover:opacity-100 text-[#F05A42] transition-opacity flex-shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {/* Row 2: Asymmetric Content Bento */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Primary Ledger: Recent Activities & Programs */}
        <section
          aria-labelledby="recent-activities-heading"
          className="lg:col-span-7 admin-card flex flex-col justify-between overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-[var(--admin-border)] flex items-center justify-between gap-3">
            <div>
              <h2 id="recent-activities-heading">Recent Activities &amp; Programs</h2>
              <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                Latest records ordered by most recent database update
              </p>
            </div>
            <Link
              to="/admin/activities"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#F05A42] hover:underline flex-shrink-0"
            >
              <span>Open Timeline</span>
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>

          <div className="flex-1">
            {loading ? (
              <div className="py-14 flex items-center justify-center">
                <Loader2 size={18} className="animate-spin text-[#F05A42]" />
              </div>
            ) : act.recent.length === 0 ? (
              <div className="py-12 px-5 text-center space-y-2">
                <Sparkles size={22} className="mx-auto text-[var(--admin-text-muted)]" />
                <p className="text-sm font-medium text-[var(--admin-text)]">No activities recorded yet</p>
                <p className="text-xs text-[var(--admin-text-muted)]">
                  Add workshops, hackathons, or technical sessions in Activities.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--admin-divider)]">
                {act.recent.map((item) => {
                  const thumb = Array.isArray(item.image_urls) ? item.image_urls[0] : ''
                  const upcoming = isUpcomingActivity(item)
                  return (
                    <Link
                      key={item.id}
                      to="/admin/activities"
                      className="group flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-[var(--admin-surface-hover)]/55 transition-colors duration-150"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {thumb ? (
                          <div className="w-11 h-11 rounded-lg overflow-hidden border border-[var(--admin-border)] bg-[var(--admin-surface-subtle)] flex-shrink-0">
                            <img
                              src={thumb}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-11 h-11 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-subtle)] flex items-center justify-center flex-shrink-0">
                            <ImageIcon
                              size={15}
                              className="text-[var(--admin-text-muted)]"
                              aria-hidden="true"
                            />
                          </div>
                        )}

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-medium text-[var(--admin-text)] truncate max-w-[240px] sm:max-w-[330px] group-hover:text-[#F05A42] transition-colors">
                              {item.title}
                            </p>
                            {upcoming && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold admin-badge-accent">
                                Upcoming
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                            <span className="font-mono font-semibold text-[#F05A42]">
                              {item.year}
                            </span>
                            {item.category && <span className="truncate">· {item.category}</span>}
                            {(item.date_label || item.activity_date) && (
                              <span className="hidden sm:inline-flex items-center gap-1">
                                <Calendar size={11} aria-hidden="true" />
                                {item.date_label || formatShortDate(item.activity_date)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 flex-shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            item.is_published !== false
                              ? 'admin-badge-success'
                              : 'admin-badge-neutral'
                          }`}
                        >
                          {item.is_published !== false ? 'Published' : 'Draft'}
                        </span>
                        <ArrowRight
                          size={14}
                          className="hidden sm:block text-[var(--admin-text-muted)] group-hover:text-[#F05A42] group-hover:translate-x-0.5 transition-all"
                          aria-hidden="true"
                        />
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        {/* Right Stack: Editorial Announcements & Recognition Spotlight + Intake Strip */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Announcements + Global Recognition Split Spotlight */}
          <section
            aria-labelledby="announcements-insights-heading"
            className="admin-card overflow-hidden flex flex-col"
          >
            <div className="p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 id="announcements-insights-heading">Announcements</h2>
                <Link
                  to="/admin/announcements"
                  className="text-xs font-semibold text-[#F05A42] hover:underline"
                >
                  Manage &rarr;
                </Link>
              </div>

              {loading ? (
                <div className="py-5 flex justify-center">
                  <Loader2 size={18} className="animate-spin text-[#F05A42]" />
                </div>
              ) : ann.recent.length === 0 ? (
                <div className="flex items-center justify-between gap-3 py-1">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[var(--admin-text)]">
                      Standby — no active notices
                    </p>
                    <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                      Homepage banner stays in quiet standby state.
                    </p>
                  </div>
                  <Link
                    to="/admin/announcements"
                    className="admin-btn-secondary px-2.5 py-1.5 text-xs flex-shrink-0"
                  >
                    Post Notice
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {ann.recent.map((notice) => (
                    <div
                      key={notice.id}
                      className="flex items-center justify-between gap-3 py-1.5 border-b last:border-b-0 border-[var(--admin-divider)]"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--admin-text)] truncate">
                          {notice.title}
                        </p>
                        <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                          {formatShortDate(notice.created_at)}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold flex-shrink-0 ${
                          notice.is_active ? 'admin-badge-success' : 'admin-badge-neutral'
                        }`}
                      >
                        {notice.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Global Recognition Recessed Spotlight Band */}
            <Link
              to="/admin/global-recognition"
              className="group bg-[var(--admin-surface-subtle)] border-t border-[var(--admin-border)] px-5 py-4 flex items-center justify-between gap-3 hover:bg-[var(--admin-surface-hover)]/65 transition-colors"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <Trophy size={13} className="text-[#F05A42] flex-shrink-0" aria-hidden="true" />
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--admin-text-secondary)]">
                    Global Recognition · {rec.entryCount} Champions
                  </span>
                </div>
                <p className="text-xs font-medium text-[var(--admin-text)] truncate group-hover:text-[#F05A42] transition-colors">
                  {rec.currentChampion
                    ? `${rec.currentChampion.academic_year} — ${rec.currentChampion.student_name}`
                    : rec.schemaMissing
                      ? 'Pending SQL setup (using safe fallback)'
                      : 'Configure current champion'}
                </p>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold flex-shrink-0 ${
                  rec.isPublished ? 'admin-badge-success' : 'admin-badge-neutral'
                }`}
              >
                {rec.isPublished ? 'Published' : 'Hidden'}
              </span>
            </Link>
          </section>

          {/* Club Registration Intake Accent Strip */}
          <section
            aria-labelledby="intake-insights-heading"
            className={`admin-card p-5 space-y-3 border-l-[3px] ${
              reg.isOpen ? 'border-l-emerald-500' : 'border-l-[#F05A42]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="intake-insights-heading" className="truncate">
                Club Registration Intake
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                  reg.isOpen ? 'admin-badge-success' : 'admin-badge-neutral'
                }`}
              >
                {loading ? 'Checking...' : reg.isOpen ? 'Open' : 'Paused'}
              </span>
            </div>

            <p className="text-xs text-[var(--admin-text-secondary)] truncate">
              {reg.isOpen
                ? reg.url
                : 'No active Google Form URL configured — Join Us displays unavailable notice.'}
            </p>

            <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-[var(--admin-text-muted)]">
              <span className="inline-flex items-center gap-1">
                <Clock size={11} aria-hidden="true" />
                Updated {formatShortDate(reg.updatedAt)}
              </span>

              <div className="flex items-center gap-3">
                {reg.isOpen && (
                  <a
                    href={reg.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#F05A42] hover:underline"
                  >
                    <span>Open Form</span>
                    <ExternalLink size={11} aria-hidden="true" />
                  </a>
                )}
                <Link
                  to="/admin/club-registrations"
                  className="font-semibold text-[var(--admin-text)] hover:text-[#F05A42] transition-colors"
                >
                  Configure &rarr;
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Row 3: Team Directory Roster & Quick Management Command Index */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Team Directory Roster */}
        <section
          aria-labelledby="team-insights-heading"
          className="lg:col-span-5 admin-card p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--admin-border)]">
            <div>
              <h2 id="team-insights-heading">Team Directory</h2>
              <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                Section distribution &amp; recent updates
              </p>
            </div>
            <Link
              to="/admin/team"
              className="text-xs font-semibold text-[#F05A42] hover:underline"
            >
              Roster &rarr;
            </Link>
          </div>

          <div className="space-y-3">
            {teamBreakdown.map((group) => {
              const pct = team.total > 0 ? Math.round((group.count / team.total) * 100) : 0
              return (
                <div key={group.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--admin-text-secondary)] font-medium">
                      {group.label}
                    </span>
                    <span className="font-mono font-semibold text-[var(--admin-text)] tabular-nums">
                      {group.count} <span className="text-[var(--admin-text-muted)] font-normal">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--admin-border)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#F05A42] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          {!loading && team.recent.length > 0 && (
            <div className="pt-3 border-t border-[var(--admin-divider)] space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--admin-text-muted)]">
                Recent Roster Updates
              </p>
              {team.recent.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between gap-2 text-xs py-1"
                >
                  <div className="min-w-0">
                    <span className="font-medium text-[var(--admin-text)] truncate block">
                      {member.name}
                    </span>
                    <span className="text-[11px] text-[var(--admin-text-muted)] truncate block">
                      {formatSectionLabel(member.section)} · {member.role || member.designation}
                    </span>
                  </div>
                  <span className="text-[11px] text-[var(--admin-text-muted)] tabular-nums flex-shrink-0">
                    {formatShortDate(member.updated_at || member.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Quick Management Command Index */}
        <section
          aria-labelledby="quick-management-heading"
          className="lg:col-span-7 admin-card p-5"
        >
          <div className="mb-4 pb-3 border-b border-[var(--admin-border)] flex items-center justify-between gap-2">
            <div>
              <h2 id="quick-management-heading">Quick Management</h2>
              <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                Direct module directory across the club workspace
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {quickShortcuts.map((shortcut) => {
              const Icon = shortcut.icon
              return (
                <Link
                  key={shortcut.to}
                  to={shortcut.to}
                  className="group flex items-center justify-between gap-3 p-3.5 rounded-lg bg-[var(--admin-surface-subtle)] border border-[var(--admin-border)] hover:border-[var(--admin-accent-border)] hover:bg-[var(--admin-surface-hover)] transition-all duration-150"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex flex-col items-center justify-center w-9 h-9 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] group-hover:border-[var(--admin-accent-border)] flex-shrink-0 transition-colors">
                      <Icon
                        size={15}
                        className="text-[#F05A42]"
                        strokeWidth={1.9}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-[var(--admin-text-muted)]">
                          {shortcut.num}
                        </span>
                        <p className="text-sm font-semibold text-[var(--admin-text)] truncate">
                          {shortcut.label}
                        </p>
                        {shortcut.badge && (
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold flex-shrink-0 ${
                              shortcut.badgeAccent === 'success'
                                ? 'admin-badge-success'
                                : 'admin-badge-neutral'
                            }`}
                          >
                            {shortcut.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--admin-text-muted)] truncate mt-0.5">
                        {shortcut.description}
                      </p>
                    </div>
                  </div>
                  <ArrowRight
                    size={14}
                    className="text-[var(--admin-text-muted)] group-hover:text-[#F05A42] group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0 transition-all duration-150 flex-shrink-0"
                    aria-hidden="true"
                  />
                </Link>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
