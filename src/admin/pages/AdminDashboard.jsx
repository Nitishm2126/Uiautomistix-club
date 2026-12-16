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

function formatSectionLabel(section) {
  if (section === 'office_bearers') return 'Office'
  if (section === 'magic') return 'MAGIC'
  if (section === 'scope') return 'SCOPE'
  return section || 'Team'
}

export default function AdminDashboard() {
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

  const statCards = [
    {
      label: 'Total Activities',
      value: act.total,
      primaryMeta: `${act.upcoming} upcoming · ${act.draft} draft`,
      secondaryMeta: act.yearSpan !== '—' ? `Span ${act.yearSpan}` : 'No years yet',
      percent: act.total > 0 ? act.publishRate : 0,
      barColor: 'bg-[#F05A42]',
      to: '/admin/activities',
      icon: Sparkles,
    },
    {
      label: 'Published Activities',
      value: act.published,
      primaryMeta: `${act.publishRate}% live on timeline`,
      secondaryMeta:
        act.withRegistration > 0
          ? `${act.withRegistration} with reg link`
          : 'Public timeline archive',
      percent: act.publishRate,
      barColor: 'bg-emerald-500',
      to: '/admin/activities',
      icon: CheckCircle2,
    },
    {
      label: 'Total Announcements',
      value: ann.total,
      primaryMeta: `${ann.active} active · ${ann.inactive} inactive`,
      secondaryMeta: ann.total > 0 ? `${ann.activeRate}% visible` : 'None posted',
      percent: ann.activeRate,
      barColor: 'bg-emerald-500',
      to: '/admin/announcements',
      icon: Megaphone,
    },
    {
      label: 'Team Members',
      value: team.total,
      primaryMeta: `${team.officeBearers} Office · ${team.magic} MAGIC · ${team.scope} SCOPE`,
      secondaryMeta: `${team.active} active profiles`,
      percent: team.total > 0 ? Math.round((team.active / team.total) * 100) : 0,
      barColor: 'bg-[#F05A42]',
      to: '/admin/team',
      icon: UserCog,
    },
  ]

  const quickShortcuts = [
    {
      label: 'Activities',
      description: 'Manage programs, events, posters & registrations',
      badge: `${act.total} ${act.total === 1 ? 'item' : 'items'}`,
      to: '/admin/activities',
      icon: Sparkles,
    },
    {
      label: 'Achievements',
      description: 'Manage achievement galleries & social posts',
      badge: `${ach.published} live`,
      to: '/admin/achievements',
      icon: Award,
    },
    {
      label: 'Announcements',
      description: 'Publish and toggle homepage banner notices',
      badge: `${ann.active} active`,
      to: '/admin/announcements',
      icon: Megaphone,
    },
    {
      label: 'Manage Team',
      description: 'Update Office Bearers, MAGIC & SCOPE profiles',
      badge: `${team.total} members`,
      to: '/admin/team',
      icon: UserCog,
    },
    {
      label: 'Global Recognition',
      description: 'Manage Global Stage heading, entries & poster',
      badge: rec.isPublished ? 'Published' : 'Hidden',
      to: '/admin/global-recognition',
      icon: Trophy,
    },
    {
      label: 'Club Registrations',
      description: 'Control public Join Us membership intake link',
      badge: reg.isOpen ? 'Open' : 'Paused',
      badgeAccent: reg.isOpen ? 'success' : 'neutral',
      to: '/admin/club-registrations',
      icon: Users,
    },
    {
      label: 'Registration Link',
      description: 'Update external form URL for club applications',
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
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1>Dashboard</h1>
            {!loading && overview?.fetchedAt && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium admin-badge-neutral tabular-nums">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                Synced {formatSyncTime(overview.fetchedAt)}
              </span>
            )}
          </div>
          <p className="text-sm text-[var(--admin-text-secondary)] mt-1">
            Live overview of Sairam UiAutomistix Club programs, announcements, team directory, and intake.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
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
            className="admin-btn-primary px-3.5 py-2 text-xs sm:text-sm"
          >
            <Plus size={15} aria-hidden="true" />
            <span>Manage Activities</span>
          </Link>
        </div>
      </div>

      {/* Partial or Full Fetch Error */}
      {overview?.error && (
        <div role="alert" className="p-3.5 flex items-start gap-2.5 text-sm admin-alert-error">
          <AlertCircle size={16} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{overview.error}</span>
        </div>
      )}

      {/* Row 1: KPI Statistics Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-busy="true">
          {[0, 1, 2, 3].map((slot) => (
            <div key={slot} className="admin-card p-5 h-[148px] flex items-center justify-center">
              <Loader2 size={18} className="animate-spin text-[#F05A42]/75" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {statCards.map((card) => {
            const Icon = card.icon
            return (
              <Link
                key={card.label}
                to={card.to}
                className="group admin-card-interactive p-5 flex flex-col justify-between gap-4 min-h-[148px]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-xs font-medium text-[var(--admin-text-secondary)] tracking-wide block">
                      {card.label}
                    </span>
                    <p className="text-[2rem] font-bold leading-none text-[var(--admin-text)] tabular-nums tracking-tight mt-2.5">
                      {card.value}
                    </p>
                  </div>
                  <span className="w-9 h-9 rounded-lg bg-[var(--admin-accent-soft)] border border-[var(--admin-accent-border)] flex items-center justify-center flex-shrink-0 transition-transform duration-150 group-hover:scale-105 motion-reduce:group-hover:scale-100">
                    <Icon size={16} className="text-[#F05A42]" strokeWidth={2} aria-hidden="true" />
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="h-1.5 w-full rounded-full bg-[var(--admin-border)] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${card.barColor}`}
                      style={{ width: `${Math.min(100, Math.max(0, card.percent))}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--admin-text-muted)]">
                    <span className="truncate">{card.primaryMeta}</span>
                    <span className="flex-shrink-0 font-medium text-[var(--admin-text-secondary)]">
                      {card.secondaryMeta}
                    </span>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}

      {/* Row 2: Live Database Insights Bento */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Recent Activities Feed */}
        <section
          aria-labelledby="recent-activities-heading"
          className="lg:col-span-7 admin-card p-5 sm:p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[var(--admin-border)]">
              <div>
                <h2 id="recent-activities-heading">Recent Activities &amp; Programs</h2>
                <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                  Latest entries sorted by most recent updates in Supabase.
                </p>
              </div>
              <Link
                to="/admin/activities"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#F05A42] hover:underline flex-shrink-0"
              >
                <span>View All</span>
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>

            {loading ? (
              <div className="py-12 flex items-center justify-center">
                <Loader2 size={18} className="animate-spin text-[#F05A42]" />
              </div>
            ) : act.recent.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <Sparkles size={22} className="mx-auto text-[var(--admin-text-muted)]" />
                <p className="text-sm font-medium text-[var(--admin-text)]">No activities recorded yet</p>
                <p className="text-xs text-[var(--admin-text-muted)]">
                  Add workshops, hackathons, or technical sessions in Activities.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--admin-divider)] mt-1">
                {act.recent.map((item) => {
                  const thumb = Array.isArray(item.image_urls) ? item.image_urls[0] : ''
                  const upcoming = isUpcomingActivity(item)
                  return (
                    <Link
                      key={item.id}
                      to="/admin/activities"
                      className="group flex items-center justify-between gap-3 py-3.5 px-2 -mx-2 rounded-lg hover:bg-[var(--admin-surface-hover)]/65 transition-colors duration-150"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {thumb ? (
                          <div className="w-10 h-10 rounded-lg overflow-hidden border border-[var(--admin-border)] bg-[var(--admin-surface-subtle)] flex-shrink-0">
                            <img
                              src={thumb}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-subtle)] flex items-center justify-center flex-shrink-0">
                            <ImageIcon
                              size={15}
                              className="text-[var(--admin-text-muted)]"
                              aria-hidden="true"
                            />
                          </div>
                        )}

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-medium text-[var(--admin-text)] truncate max-w-[260px] sm:max-w-[340px] group-hover:text-[#F05A42] transition-colors">
                              {item.title}
                            </p>
                            {upcoming && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold admin-badge-accent">
                                Upcoming
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2.5 text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                            <span className="tabular-nums font-medium text-[var(--admin-text-secondary)]">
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

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            item.is_published !== false
                              ? 'admin-badge-success'
                              : 'admin-badge-neutral'
                          }`}
                        >
                          {item.is_published !== false ? 'Published' : 'Draft'}
                        </span>
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        {/* Right Stack: Announcements + Global Recognition + Club Intake */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Announcements & Global Recognition Snapshot */}
          <section
            aria-labelledby="announcements-insights-heading"
            className="admin-card p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--admin-border)]">
              <h2 id="announcements-insights-heading">Announcements &amp; Recognition</h2>
              <Link
                to="/admin/announcements"
                className="text-xs font-semibold text-[#F05A42] hover:underline"
              >
                Manage
              </Link>
            </div>

            {loading ? (
              <div className="py-6 flex justify-center">
                <Loader2 size={18} className="animate-spin text-[#F05A42]" />
              </div>
            ) : ann.recent.length === 0 ? (
              <div className="admin-well p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[var(--admin-text)]">
                    No active or draft announcements
                  </p>
                  <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                    Homepage banner shows standby state until an announcement is active.
                  </p>
                </div>
                <Link
                  to="/admin/announcements"
                  className="admin-btn-secondary px-2.5 py-1.5 text-xs flex-shrink-0"
                >
                  Add
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {ann.recent.map((notice) => (
                  <div
                    key={notice.id}
                    className="admin-well px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--admin-text)] truncate">
                        {notice.title}
                      </p>
                      <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                        Posted {formatShortDate(notice.created_at)}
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

            {/* Global Recognition Compact Row */}
            <div className="pt-3 border-t border-[var(--admin-divider)] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Trophy size={13} className="text-[#F05A42] flex-shrink-0" aria-hidden="true" />
                  <span className="text-xs font-semibold text-[var(--admin-text)] truncate">
                    Global Recognition ({rec.entryCount})
                  </span>
                </div>
                <p className="text-[11px] text-[var(--admin-text-muted)] truncate mt-0.5">
                  {rec.currentChampion
                    ? `Current: ${rec.currentChampion.academic_year} · ${rec.currentChampion.student_name}`
                    : rec.schemaMissing
                      ? 'Pending SQL setup (using safe fallback)'
                      : 'No current champion set'}
                </p>
              </div>
              <Link
                to="/admin/global-recognition"
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex-shrink-0 ${
                  rec.isPublished ? 'admin-badge-success' : 'admin-badge-neutral'
                }`}
              >
                {rec.isPublished ? 'Published' : 'Hidden'}
              </Link>
            </div>
          </section>

          {/* Club Registration & Intake Status */}
          <section
            aria-labelledby="intake-insights-heading"
            className="admin-card p-5 sm:p-6 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <h2 id="intake-insights-heading" className="truncate">
                  Club Registration Intake
                </h2>
              </div>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                  reg.isOpen ? 'admin-badge-success' : 'admin-badge-neutral'
                }`}
              >
                {loading ? 'Checking...' : reg.isOpen ? 'Open' : 'Paused'}
              </span>
            </div>

            <p className="text-xs text-[var(--admin-text-secondary)] truncate">
              {reg.isOpen
                ? reg.url
                : 'No active Google Form URL configured — Join Us shows unavailable notice.'}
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

      {/* Row 3: Team Directory Insights & Quick Management */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Team Directory Snapshot */}
        <section
          aria-labelledby="team-insights-heading"
          className="lg:col-span-5 admin-card p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--admin-border)]">
            <div>
              <h2 id="team-insights-heading">Team Directory</h2>
              <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                Distribution &amp; recent profile updates
              </p>
            </div>
            <Link
              to="/admin/team"
              className="text-xs font-semibold text-[#F05A42] hover:underline"
            >
              Manage
            </Link>
          </div>

          <div className="space-y-2.5">
            {teamBreakdown.map((group) => {
              const pct = team.total > 0 ? Math.round((group.count / team.total) * 100) : 0
              return (
                <div key={group.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--admin-text-secondary)] font-medium">
                      {group.label}
                    </span>
                    <span className="tabular-nums font-semibold text-[var(--admin-text)]">
                      {group.count}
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
            <div className="pt-2 border-t border-[var(--admin-divider)] space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
                Latest Updated Profiles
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

        {/* Quick Management Grid */}
        <section
          aria-labelledby="quick-management-heading"
          className="lg:col-span-7 admin-card p-5 sm:p-6"
        >
          <div className="mb-4 pb-3 border-b border-[var(--admin-border)] flex items-center justify-between gap-2">
            <div>
              <h2 id="quick-management-heading">Quick Management</h2>
              <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                Jump directly into any club module.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {quickShortcuts.map((shortcut) => {
              const Icon = shortcut.icon
              return (
                <Link
                  key={shortcut.to}
                  to={shortcut.to}
                  className="group flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[var(--admin-surface-subtle)] border border-[var(--admin-border)] hover:border-[var(--admin-accent-border)] hover:bg-[var(--admin-surface-hover)] hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 transition-all duration-150"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-lg bg-[var(--admin-accent-soft)] border border-[var(--admin-accent-border)] flex items-center justify-center flex-shrink-0">
                      <Icon size={16} className="text-[#F05A42]" strokeWidth={2} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-[var(--admin-text)] truncate">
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
                    size={15}
                    className="text-[var(--admin-text-muted)] group-hover:text-[#F05A42] group-hover:translate-x-0.5 transition-all duration-150 flex-shrink-0"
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
