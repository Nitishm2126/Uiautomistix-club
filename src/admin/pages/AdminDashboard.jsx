import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Calendar,
  ClipboardList,
  Megaphone,
  UserCog,
  Users,
  Link2,
  ArrowRight,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { getAllEvents } from '../../services/eventsService'
import { getAllAnnouncements } from '../../services/announcementsService'
import { getAllTeamMembers } from '../../services/teamService'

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
      to: '/admin/events',
      icon: Calendar,
    },
    {
      label: 'Published Events',
      value: stats.publishedEvents,
      to: '/admin/events',
      icon: Calendar,
    },
    {
      label: 'Total Announcements',
      value: stats.totalAnnouncements,
      to: '/admin/announcements',
      icon: Megaphone,
    },
    {
      label: 'Team Members',
      value: stats.totalTeamMembers,
      to: '/admin/team',
      icon: UserCog,
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white" style={{ fontFamily: 'var(--font-heading)' }}>
          Dashboard
        </h1>
        <p className="text-sm text-white/55 mt-1">
          Overview of events, announcements, and registration settings.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/25 flex items-start gap-2.5 text-sm text-red-300"
        >
          <AlertCircle size={16} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-sm text-white/55">
          <Loader2 size={18} className="animate-spin text-[#F05A42]" />
          <span>Loading overview...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((card) => {
            const Icon = card.icon
            return (
              <Link
                key={card.label}
                to={card.to}
                className="block bg-[#121212] border border-white/[0.08] hover:border-[#F05A42]/45 rounded-xl p-5 transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium text-white/60 uppercase tracking-wider">
                    {card.label}
                  </span>
                  <Icon size={16} className="text-[#F05A42]" aria-hidden="true" />
                </div>
                <p
                  className="text-3xl font-bold text-white tabular-nums"
                  style={{ fontFamily: 'var(--font-heading)' }}
                >
                  {card.value}
                </p>
              </Link>
            )
          })}
        </div>
      )}

      {/* Quick Actions */}
      <div className="bg-[#121212] border border-white/[0.08] rounded-xl p-5">
        <h2 className="text-base font-semibold text-white mb-3">Quick Management</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <Link
            to="/admin/events"
            className="flex items-center justify-between gap-2 px-4 py-3 rounded-lg bg-[#0A0A0A] border border-white/[0.08] hover:border-[#F05A42]/45 text-sm font-medium text-white transition-colors"
          >
            <span className="flex items-center gap-2">
              <Calendar size={15} className="text-[#F05A42]" aria-hidden="true" />
              Events
            </span>
            <ArrowRight size={14} className="text-white/45" aria-hidden="true" />
          </Link>

          <Link
            to="/admin/event-registrations"
            className="flex items-center justify-between gap-2 px-4 py-3 rounded-lg bg-[#0A0A0A] border border-white/[0.08] hover:border-[#F05A42]/45 text-sm font-medium text-white transition-colors"
          >
            <span className="flex items-center gap-2">
              <ClipboardList size={15} className="text-[#F05A42]" aria-hidden="true" />
              Event Registrations
            </span>
            <ArrowRight size={14} className="text-white/45" aria-hidden="true" />
          </Link>

          <Link
            to="/admin/announcements"
            className="flex items-center justify-between gap-2 px-4 py-3 rounded-lg bg-[#0A0A0A] border border-white/[0.08] hover:border-[#F05A42]/45 text-sm font-medium text-white transition-colors"
          >
            <span className="flex items-center gap-2">
              <Megaphone size={15} className="text-[#F05A42]" aria-hidden="true" />
              Announcements
            </span>
            <ArrowRight size={14} className="text-white/45" aria-hidden="true" />
          </Link>

          <Link
            to="/admin/team"
            className="flex items-center justify-between gap-2 px-4 py-3 rounded-lg bg-[#0A0A0A] border border-white/[0.08] hover:border-[#F05A42]/45 text-sm font-medium text-white transition-colors"
          >
            <span className="flex items-center gap-2">
              <UserCog size={15} className="text-[#F05A42]" aria-hidden="true" />
              Manage Team
            </span>
            <ArrowRight size={14} className="text-white/45" aria-hidden="true" />
          </Link>

          <Link
            to="/admin/club-registrations"
            className="flex items-center justify-between gap-2 px-4 py-3 rounded-lg bg-[#0A0A0A] border border-white/[0.08] hover:border-[#F05A42]/45 text-sm font-medium text-white transition-colors"
          >
            <span className="flex items-center gap-2">
              <Users size={15} className="text-[#F05A42]" aria-hidden="true" />
              Club Registrations
            </span>
            <ArrowRight size={14} className="text-white/45" aria-hidden="true" />
          </Link>

          <Link
            to="/admin/registration-link"
            className="flex items-center justify-between gap-2 px-4 py-3 rounded-lg bg-[#0A0A0A] border border-white/[0.08] hover:border-[#F05A42]/45 text-sm font-medium text-white transition-colors"
          >
            <span className="flex items-center gap-2">
              <Link2 size={15} className="text-[#F05A42]" aria-hidden="true" />
              Registration Link
            </span>
            <ArrowRight size={14} className="text-white/45" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  )
}
