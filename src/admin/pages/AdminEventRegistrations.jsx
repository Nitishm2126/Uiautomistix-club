import { useEffect, useState } from 'react'
import {
  ExternalLink,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Info,
  Calendar,
  MapPin,
} from 'lucide-react'
import { getAllEvents, updateEvent } from '../../services/eventsService'

function formatEventDate(value) {
  if (!value) return 'Date TBA'
  const parsed = new Date(`${value}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export default function AdminEventRegistrations() {
  const [events, setEvents] = useState([])
  const [urlDrafts, setUrlDrafts] = useState({})
  const [savingId, setSavingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      const { data, error: fetchError } = await getAllEvents()
      if (!active) return
      if (fetchError) {
        setError(fetchError.message || 'Failed to load events.')
      } else {
        const list = data || []
        setEvents(list)
        const initialDrafts = {}
        list.forEach((ev) => {
          initialDrafts[ev.id] = ev.registration_url || ''
        })
        setUrlDrafts(initialDrafts)
      }
      setLoading(false)
    }
    load()
    return () => {
      active = false
    }
  }, [])

  const handleSaveUrl = async (event) => {
    setError('')
    setSuccess('')
    const nextUrl = (urlDrafts[event.id] || '').trim()

    if (nextUrl && !/^https?:\/\//i.test(nextUrl)) {
      setError(`Registration URL for "${event.title}" must start with http:// or https://`)
      return
    }

    setSavingId(event.id)
    const { error: updateError } = await updateEvent(event.id, {
      registration_url: nextUrl || null,
    })
    setSavingId(null)

    if (updateError) {
      setError(updateError.message || 'Failed to save registration URL.')
      return
    }

    setEvents((prev) =>
      prev.map((item) =>
        item.id === event.id ? { ...item, registration_url: nextUrl || null } : item
      )
    )
    setSuccess(`Registration URL updated for "${event.title}".`)
  }

  const configuredCount = events.filter((ev) => Boolean(ev.registration_url?.trim())).length

  return (
    <div className="space-y-6">
      <div>
        <h1>Event Registrations</h1>
        <p className="text-sm text-[var(--admin-text-secondary)] mt-1">
          Manage individual event registration links shown on published event cards ({configuredCount}{' '}
          of {events.length} configured).
        </p>
      </div>

      {/* Clear data-source notice */}
      <div className="admin-card p-4 flex items-start gap-3 text-xs text-[var(--admin-text-secondary)]">
        <Info size={16} className="text-[#F05A42] flex-shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          Event registrations currently use external registration forms linked per event (such as
          Google Forms or UiPath Community links). Student response entries are stored in the
          linked form provider until a dedicated registration-submissions table is configured.
        </p>
      </div>

      {error && (
        <div role="alert" className="p-3.5 flex items-start gap-2.5 text-sm admin-alert-error">
          <AlertCircle size={16} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div role="status" className="p-3.5 flex items-start gap-2.5 text-sm admin-alert-success">
          <CheckCircle2 size={16} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{success}</span>
        </div>
      )}

      <div className="admin-card overflow-hidden">
        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-[var(--admin-text-secondary)]">
            <Loader2 size={18} className="animate-spin text-[#F05A42]" />
            <span>Loading event registrations...</span>
          </div>
        ) : events.length === 0 ? (
          <div className="py-12 px-6 text-center text-sm text-[var(--admin-text-secondary)]">
            No events found yet. Add events in the Events module to configure their registration links.
          </div>
        ) : (
          <div className="divide-y divide-[var(--admin-divider)]">
            {events.map((event) => {
              const currentDraft = urlDrafts[event.id] ?? ''
              const savedUrl = event.registration_url || ''
              const isDirty = currentDraft.trim() !== savedUrl.trim()
              const isPublished = (event.status || '').toLowerCase() === 'published'

              return (
                <div
                  key={event.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[var(--admin-surface-hover)]/50 transition-colors duration-150"
                >
                  <div className="space-y-1 min-w-0 lg:max-w-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[var(--admin-text)]">
                        {event.title}
                      </h3>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          isPublished ? 'admin-badge-success' : 'admin-badge-neutral'
                        }`}
                      >
                        {isPublished ? 'Published' : 'Draft'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--admin-text-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar size={12} className="text-[#F05A42]" aria-hidden="true" />
                        {formatEventDate(event.event_date)}
                      </span>
                      {event.location && (
                        <span className="inline-flex items-center gap-1 truncate max-w-[220px]">
                          <MapPin size={12} className="text-[#F05A42]" aria-hidden="true" />
                          {event.location}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 lg:max-w-xl">
                    <input
                      type="url"
                      value={currentDraft}
                      onChange={(e) =>
                        setUrlDrafts((prev) => ({ ...prev, [event.id]: e.target.value }))
                      }
                      placeholder="https://forms.gle/..."
                      aria-label={`Registration URL for ${event.title}`}
                      className="admin-input flex-1 px-3.5 py-2 text-xs sm:text-sm"
                    />

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveUrl(event)}
                        disabled={savingId === event.id || !isDirty}
                        className="px-3.5 py-2 text-xs admin-btn-primary disabled:opacity-45"
                      >
                        {savingId === event.id ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <Save size={13} aria-hidden="true" />
                        )}
                        <span>Save</span>
                      </button>

                      {savedUrl && (
                        <a
                          href={savedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-2 text-xs admin-btn-secondary"
                          title="Open registration form"
                        >
                          <span>Open</span>
                          <ExternalLink size={13} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
