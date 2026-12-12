import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Calendar,
  Sparkles,
  CheckCircle2,
  ClipboardList,
  Megaphone,
  UserCog,
  Users,
  Link2,
  ArrowRight,
  Loader2,
  AlertCircle,
  Trophy,
} from 'lucide-react'
import { getAllEvents } from '../../services/eventsService'
import { getAllAnnouncements } from '../../services/announcementsService'
import { getAllTeamMembers } from '../../services/teamService'

const QUICK_SHORTCUTS = [
  {
    label: 'Activities',
    description: 'Manage timeline milestones, years & galleries',
    to: '/admin/activities',
    icon: Sparkles,
  },
  {
    label: 'Events',
    description: 'Create, edit, publish, and manage posters',
    to: '/admin/events',
    icon: Calendar,
  },
  {
    label: 'Event Registrations',
    description: 'Configure per-event registration form links',
    to: '/admin/event-registrations',
    icon: ClipboardList,
  },
  {
    label: 'Announcements',
    description: 'Publish and toggle homepage notices',
    to: '/admin/announcements',
    icon: Megaphone,
  },
  {
    label: 'Manage Team',
    description: 'Update Office Bearers, MAGIC, and SCOPE',
    to: '/admin/team',
    icon: UserCog,
  },
  {
    label: 'Global Recognition',
    description: 'Manage Global Stage champions & poster',
    to: '/admin/global-recognition',
    icon: Trophy,
  },
  {
    label: 'Club Registrations',
    description: 'Review and control club membership intake',
    to: '/admin/club-registrations',
    icon: Users,
  },
  {
    label: 'Registration Link',
    description: 'Update the public Join Us form destination',
    to: '/admin/registration-link',
    icon: Link2,
  },
]

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalEvents: 0,
    publishedEvents: 0,
    totalAnnouncements: 0,
    totalTeamMembers: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadSummary() {
      setLoading(true)
      setError('')

      const [eventsRes, announcementsRes, teamRes] = await Promise.all([
        getAllEvents(),
        getAllAnnouncements(),
        getAllTeamMembers(),
      ])

      if (!active) return

      if (eventsRes.error || announcementsRes.error) {
        setError(
          eventsRes.error?.message ||
            announcementsRes.error?.message ||
            'Failed to load dashboard summary.'
        )
      }

      const events = eventsRes.data || []
      const announcements = announcementsRes.data || []
      const teamMembers = teamRes.error ? [] : teamRes.data || []
      const publishedCount = events.filter(
        (ev) => (ev.status || '').toLowerCase() === 'published'
      ).length

      setStats({
        totalEvents: events.length,
        publishedEvents: publishedCount,
        totalAnnouncements: announcements.length,
        totalTeamMembers: teamMembers.length,
      })
      setLoading(false)
    }

    loadSummary()
    return () => {
      active = false
    }
  }, [])

  const cards = [
    {
      label: 'Total Events',
      value: stats.totalEvents,
      hint: 'All recorded club events',
      to: '/admin/events',
      icon: Calendar,
    },
    {
      label: 'Published Events',
      value: stats.publishedEvents,
      hint: 'Visible on public website',
      to: '/admin/events',
      icon: CheckCircle2,
    },
    {
      label: 'Total Announcements',
      value: stats.totalAnnouncements,
      hint: 'Active & inactive notices',
      to: '/admin/announcements',
      icon: Megaphone,
    },
    {
      label: 'Team Members',
      value: stats.totalTeamMembers,
      hint: 'Office, MAGIC & SCOPE',
      to: '/admin/team',
      icon: UserCog,
    },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-1">
        <div>
          <h1>Dashboard</h1>
          <p className="text-sm text-[var(--admin-text-secondary)] mt-1">
            Overview of events, announcements, team directory, and registration settings.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 flex items-start gap-2.5 text-sm admin-alert-error"
        >
          <AlertCircle size={16} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Statistics Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-busy="true">
          {[0, 1, 2, 3].map((slot) => (
            <div key={slot} className="admin-card p-5 h-[124px] flex items-center justify-center">
              <Loader2 size={18} className="animate-spin text-[#F05A42]/70" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((card) => {
            const Icon = card.icon
            return (
              <Link
                key={card.label}
                to={card.to}
                className="group admin-card-interactive p-5 flex flex-col justify-between min-h-[124px]"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="text-xs font-medium text-[var(--admin-text-secondary)] tracking-wide">
                    {card.label}
                  </span>
                  <span className="w-8 h-8 rounded-lg bg-[var(--admin-accent-soft)] border border-[var(--admin-accent-border)] flex items-center justify-center flex-shrink-0">
                    <Icon size={15} className="text-[#F05A42]" strokeWidth={2} aria-hidden="true" />
                  </span>
                </div>

                <div className="mt-3">
                  <p className="text-[1.875rem] font-bold leading-none text-[var(--admin-text)] tabular-nums tracking-tight">
                    {card.value}
                  </p>
                  <p className="text-[11px] text-[var(--admin-text-muted)] mt-2 truncate">
                    {card.hint}
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      )}

      {/* Quick Management Section */}
      <section aria-labelledby="quick-management-heading" className="admin-card p-5 sm:p-6">
        <div className="mb-4">
          <h2 id="quick-management-heading">Quick Management</h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            Direct shortcuts to manage club content and public integrations.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {QUICK_SHORTCUTS.map((shortcut) => {
            const Icon = shortcut.icon
            return (
              <Link
                key={shortcut.to}
                to={shortcut.to}
                className="group flex items-center justify-between gap-3 p-3.5 rounded-lg bg-[var(--admin-surface-subtle)] border border-[var(--admin-border)] hover:border-[var(--admin-accent-border)] hover:bg-[var(--admin-surface-hover)] transition-all duration-150"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-[var(--admin-accent-soft)] border border-[var(--admin-accent-border)] flex items-center justify-center flex-shrink-0">
                    <Icon size={15} className="text-[#F05A42]" strokeWidth={2} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--admin-text)] truncate">
                      {shortcut.label}
                    </p>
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
  )
}
