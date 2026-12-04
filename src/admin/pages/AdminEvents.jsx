import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, Loader2, AlertCircle, CheckCircle2, X } from 'lucide-react'
import {
  getAllEvents,
  createEvent,
  updateEvent,
  deleteEvent,
} from '../../services/eventsService'

const EMPTY_FORM = {
  title: '',
  description: '',
  event_date: '',
  location: '',
  image_url: '',
  registration_url: '',
  status: 'draft',
}

export default function AdminEvents() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  const loadEvents = async () => {
    setLoading(true)
    setError('')
    const { data, error: fetchError } = await getAllEvents()
    if (fetchError) {
      setError(fetchError.message || 'Failed to load events.')
    } else {
      setEvents(data || [])
    }
    setLoading(false)
  }

  useEffect(() => {
    let active = true
    async function init() {
      const { data, error: fetchError } = await getAllEvents()
      if (!active) return
      if (fetchError) {
        setError(fetchError.message || 'Failed to load events.')
      } else {
        setEvents(data || [])
      }
      setLoading(false)
    }
    init()
    return () => {
      active = false
    }
  }, [])

  const openCreateForm = () => {
    setEditingId(null)
    setFormData(EMPTY_FORM)
    setError('')
    setSuccess('')
    setFormOpen(true)
  }

  const openEditForm = (event) => {
    setEditingId(event.id)
    setFormData({
      title: event.title || '',
      description: event.description || '',
      event_date: event.event_date || '',
      location: event.location || '',
      image_url: event.image_url || '',
      registration_url: event.registration_url || '',
      status: event.status || 'draft',
    })
    setError('')
    setSuccess('')
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditingId(null)
    setFormData(EMPTY_FORM)
  }

  const handleSubmit = async (e, overrideStatus) => {
    e?.preventDefault()
    setError('')
    setSuccess('')

    const title = formData.title.trim()
    if (!title) {
      setError('Event Title is required.')
      return
    }

    const status = overrideStatus || formData.status || 'draft'
    const parsedYear = formData.event_date
      ? Number(formData.event_date.slice(0, 4))
      : new Date().getFullYear()

    const payload = {
      title,
      description: formData.description.trim() || null,
      event_date: formData.event_date || null,
      year: Number.isFinite(parsedYear) ? parsedYear : new Date().getFullYear(),
      location: formData.location.trim() || null,
      image_url: formData.image_url.trim() || null,
      registration_url: formData.registration_url.trim() || null,
      status,
    }

    setSaving(true)
    if (editingId) {
      const { error: updateError } = await updateEvent(editingId, payload)
      if (updateError) {
        setError(updateError.message || 'Failed to update event.')
        setSaving(false)
        return
      }
      setSuccess('Event updated successfully.')
    } else {
      const { error: createError } = await createEvent(payload)
      if (createError) {
        setError(createError.message || 'Failed to create event.')
        setSaving(false)
        return
      }
      setSuccess('Event created successfully.')
    }

    setSaving(false)
    closeForm()
    await loadEvents()
  }

  const handleToggleStatus = async (event) => {
    setError('')
    setSuccess('')
    const nextStatus =
      (event.status || '').toLowerCase() === 'published' ? 'draft' : 'published'

    const { error: updateError } = await updateEvent(event.id, { status: nextStatus })
    if (updateError) {
      setError(updateError.message || 'Failed to update event status.')
      return
    }
    setEvents((prev) =>
      prev.map((item) => (item.id === event.id ? { ...item, status: nextStatus } : item))
    )
    setSuccess(
      nextStatus === 'published' ? 'Event published.' : 'Event moved to draft.'
    )
  }

  const handleDelete = async (id) => {
    setError('')
    setSuccess('')
    const { error: deleteError } = await deleteEvent(id)
    if (deleteError) {
      setError(deleteError.message || 'Failed to delete event.')
      return
    }
    setEvents((prev) => prev.filter((item) => item.id !== id))
    setConfirmDeleteId(null)
    setSuccess('Event deleted.')
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white" style={{ fontFamily: 'var(--font-heading)' }}>
            Manage Events
          </h1>
          <p className="text-sm text-white/55 mt-1">
            Add, edit, publish, or remove club events in Supabase.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#F05A42] hover:bg-[#D84932] text-white text-sm font-semibold transition-colors self-start sm:self-auto"
        >
          <Plus size={16} aria-hidden="true" />
          <span>Add Event</span>
        </button>
      </div>

      {/* Feedback */}
      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/25 flex items-start gap-2.5 text-sm text-red-300"
        >
          <AlertCircle size={16} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-start gap-2.5 text-sm text-emerald-300"
        >
          <CheckCircle2 size={16} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{success}</span>
        </div>
      )}

      {/* Create / Edit Form */}
      {formOpen && (
        <div className="bg-[#121212] border border-white/[0.1] rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-white/[0.08]">
            <h2 className="text-base font-semibold text-white">
              {editingId ? 'Edit Event' : 'Add New Event'}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              aria-label="Close form"
              className="w-8 h-8 rounded-lg border border-white/10 text-white/70 hover:text-white flex items-center justify-center"
            >
              <X size={15} />
            </button>
          </div>

          <form onSubmit={(e) => handleSubmit(e)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="event-title" className="block text-xs font-medium text-white/75 mb-1.5">
                  Event Title <span className="text-[#F05A42]">*</span>
                </label>
                <input
                  id="event-title"
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., UiPath Automation Bootcamp"
                  required
                  disabled={saving}
                  className="w-full rounded-lg bg-[#0A0A0A] border border-white/[0.14] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#F05A42]"
                />
              </div>

              <div>
                <label htmlFor="event-date" className="block text-xs font-medium text-white/75 mb-1.5">
                  Event Date
                </label>
                <input
                  id="event-date"
                  type="date"
                  value={formData.event_date}
                  onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                  disabled={saving}
                  className="w-full rounded-lg bg-[#0A0A0A] border border-white/[0.14] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#F05A42]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="event-description" className="block text-xs font-medium text-white/75 mb-1.5">
                Description
              </label>
              <textarea
                id="event-description"
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Event summary and key details"
                disabled={saving}
                className="w-full rounded-lg bg-[#0A0A0A] border border-white/[0.14] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#F05A42]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="event-location" className="block text-xs font-medium text-white/75 mb-1.5">
                  Location
                </label>
                <input
                  id="event-location"
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="e.g., Alpha Hall, Sairam Engineering College"
                  disabled={saving}
                  className="w-full rounded-lg bg-[#0A0A0A] border border-white/[0.14] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#F05A42]"
                />
              </div>

              <div>
                <label htmlFor="event-status" className="block text-xs font-medium text-white/75 mb-1.5">
                  Status
                </label>
                <select
                  id="event-status"
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  disabled={saving}
                  className="w-full rounded-lg bg-[#0A0A0A] border border-white/[0.14] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#F05A42]"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="event-image-url" className="block text-xs font-medium text-white/75 mb-1.5">
                  Image URL
                </label>
                <input
                  id="event-image-url"
                  type="url"
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  placeholder="https://..."
                  disabled={saving}
                  className="w-full rounded-lg bg-[#0A0A0A] border border-white/[0.14] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#F05A42]"
                />
              </div>

              <div>
                <label htmlFor="event-registration-url" className="block text-xs font-medium text-white/75 mb-1.5">
                  Registration URL
                </label>
                <input
                  id="event-registration-url"
                  type="url"
                  value={formData.registration_url}
                  onChange={(e) => setFormData({ ...formData, registration_url: e.target.value })}
                  placeholder="https://forms.gle/..."
                  disabled={saving}
                  className="w-full rounded-lg bg-[#0A0A0A] border border-white/[0.14] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#F05A42]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="px-4 py-2 rounded-lg border border-white/15 text-sm font-medium text-white/75 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={(e) => handleSubmit(e, 'draft')}
                disabled={saving}
                className="px-4 py-2 rounded-lg border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-sm font-semibold text-white"
              >
                Save as Draft
              </button>
              <button
                type="button"
                onClick={(e) => handleSubmit(e, 'published')}
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[#F05A42] hover:bg-[#D84932] text-sm font-semibold text-white inline-flex items-center gap-2 disabled:opacity-60"
              >
                {saving && <Loader2 size={14} className="animate-spin" />}
                <span>{editingId ? 'Save & Publish' : 'Publish Event'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Events Table */}
      <div className="bg-[#121212] border border-white/[0.08] rounded-xl overflow-hidden">
        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-white/55">
            <Loader2 size={18} className="animate-spin text-[#F05A42]" />
            <span>Loading events...</span>
          </div>
        ) : events.length === 0 ? (
          <div className="py-12 px-4 text-center text-sm text-white/50">
            No events found in the database. Click &ldquo;Add Event&rdquo; to create one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] bg-white/[0.02] text-xs uppercase tracking-wider text-white/50">
                  <th className="px-4 py-3 font-semibold">Event</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Location</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {events.map((event) => {
                  const isPublished = (event.status || '').toLowerCase() === 'published'
                  return (
                    <tr key={event.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3.5 min-w-[200px]">
                        <p className="font-semibold text-white">{event.title}</p>
                        {event.description && (
                          <p className="text-xs text-white/50 line-clamp-1 mt-0.5">
                            {event.description}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-white/70 whitespace-nowrap tabular-nums">
                        {event.event_date || (event.year ? String(event.year) : '—')}
                      </td>
                      <td className="px-4 py-3.5 text-white/70 min-w-[140px]">
                        {event.location || '—'}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                            isPublished
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-white/[0.06] text-white/65 border border-white/10'
                          }`}
                        >
                          {event.status || 'draft'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(event)}
                            className="px-2.5 py-1 rounded-md border border-white/12 text-xs font-medium text-white/80 hover:border-[#F05A42] hover:text-[#F05A42] transition-colors"
                          >
                            {isPublished ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditForm(event)}
                            aria-label={`Edit ${event.title}`}
                            className="p-1.5 rounded-md border border-white/12 text-white/75 hover:text-white hover:bg-white/[0.06]"
                          >
                            <Pencil size={14} />
                          </button>
                          {confirmDeleteId === event.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDelete(event.id)}
                                className="px-2 py-1 rounded-md bg-red-600 text-white text-xs font-semibold"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded-md border border-white/12 text-white/70 text-xs"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(event.id)}
                              aria-label={`Delete ${event.title}`}
                              className="p-1.5 rounded-md border border-white/12 text-white/75 hover:text-red-400 hover:border-red-500/40"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
