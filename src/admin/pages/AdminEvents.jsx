import { useEffect, useRef, useState } from 'react'
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
  Upload,
  Image as ImageIcon,
  Download,
  ExternalLink,
  CloudUpload,
} from 'lucide-react'
import {
  getAllEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  migrateLegacyEvents,
  migrateEventImagesToStorage,
} from '../../services/eventsService'
import {
  EVENT_IMAGES_BUCKET,
  uploadEventImage,
  removeStorageImageByUrl,
  isSupabaseStorageUrl,
} from '../../services/storageService'
import { LEGACY_WEBSITE_EVENTS } from '../../data/legacyEventsMigration'

const EMPTY_FORM = {
  title: '',
  description: '',
  event_date: '',
  location: '',
  image_url: '',
  registration_url: '',
  status: 'draft',
}

function formatEventDate(value) {
  if (!value) return '—'
  const parsed = new Date(`${value}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export default function AdminEvents() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadNotice, setUploadNotice] = useState('')
  const [migrating, setMigrating] = useState(false)
  const [migratingImages, setMigratingImages] = useState(false)
  const [migrationProgress, setMigrationProgress] = useState(null)
  const [error, setError] = useState('')
  const [modalError, setModalError] = useState('')
  const [success, setSuccess] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [originalImageUrl, setOriginalImageUrl] = useState('')
  const [previewObjectUrl, setPreviewObjectUrl] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const stagedUploadsRef = useRef([])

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

  useEffect(() => {
    if (!formOpen) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !saving && !uploadingImage) {
        const pendingUrls = stagedUploadsRef.current
        stagedUploadsRef.current = []
        pendingUrls.forEach((url) => {
          removeStorageImageByUrl(url, EVENT_IMAGES_BUCKET)
        })
        setFormOpen(false)
        setEditingId(null)
        setFormData(EMPTY_FORM)
        setOriginalImageUrl('')
        setUploadProgress(0)
        setUploadNotice('')
        setModalError('')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [formOpen, saving, uploadingImage])

  useEffect(() => {
    return () => {
      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl)
      }
    }
  }, [previewObjectUrl])

  const resetPreviewUrl = () => {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl)
      setPreviewObjectUrl('')
    }
  }

  const openCreateForm = () => {
    resetPreviewUrl()
    stagedUploadsRef.current = []
    setEditingId(null)
    setFormData(EMPTY_FORM)
    setOriginalImageUrl('')
    setUploadProgress(0)
    setUploadNotice('')
    setModalError('')
    setError('')
    setSuccess('')
    setFormOpen(true)
  }

  const openEditForm = (event) => {
    resetPreviewUrl()
    stagedUploadsRef.current = []
    setEditingId(event.id)
    setOriginalImageUrl(event.image_url || '')
    setFormData({
      title: event.title || '',
      description: event.description || '',
      event_date: event.event_date || '',
      location: event.location || '',
      image_url: event.image_url || '',
      registration_url: event.registration_url || '',
      status: (event.status || 'draft').toLowerCase() === 'published' ? 'published' : 'draft',
    })
    setUploadProgress(0)
    setUploadNotice('')
    setModalError('')
    setError('')
    setSuccess('')
    setFormOpen(true)
  }

  const closeForm = ({ keepSavedUrl = '' } = {}) => {
    const unusedUrls = stagedUploadsRef.current.filter((url) => url && url !== keepSavedUrl)
    stagedUploadsRef.current = []
    unusedUrls.forEach((url) => {
      removeStorageImageByUrl(url, EVENT_IMAGES_BUCKET)
    })
    resetPreviewUrl()
    setFormOpen(false)
    setEditingId(null)
    setFormData(EMPTY_FORM)
    setOriginalImageUrl('')
    setUploadProgress(0)
    setUploadNotice('')
    setModalError('')
  }

  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setModalError('')
    setUploadNotice('')
    resetPreviewUrl()
    const tempUrl = URL.createObjectURL(file)
    setPreviewObjectUrl(tempUrl)

    setUploadingImage(true)
    setUploadProgress(5)
    const { url, error: uploadError } = await uploadEventImage(file, {
      onProgress: (pct) => setUploadProgress(pct),
    })
    setUploadingImage(false)

    if (uploadError) {
      resetPreviewUrl()
      setUploadProgress(0)
      setModalError(
        uploadError.message ||
          'Image upload failed. Ensure the "event-images" storage bucket and admin policies are configured.'
      )
      return
    }

    stagedUploadsRef.current = [...stagedUploadsRef.current, url]
    setFormData((prev) => ({ ...prev, image_url: url }))
    setUploadNotice('Image uploaded to Supabase Storage. Save changes to apply.')
  }

  const handleClearImage = () => {
    resetPreviewUrl()
    setUploadProgress(0)
    setUploadNotice('')
    setFormData((prev) => ({ ...prev, image_url: '' }))
  }

  const handleSubmit = async (e, overrideStatus) => {
    e?.preventDefault()
    setModalError('')
    setError('')
    setSuccess('')

    const title = formData.title.trim()
    if (!title) {
      setModalError('Event Title is required.')
      return
    }

    if (uploadingImage) {
      setModalError('Please wait for the image upload to finish.')
      return
    }

    const status = overrideStatus || formData.status || 'draft'

    const payload = {
      title,
      description: formData.description.trim() || null,
      event_date: formData.event_date || null,
      location: formData.location.trim() || null,
      image_url: formData.image_url.trim() || null,
      registration_url: formData.registration_url.trim() || null,
      status,
    }

    setSaving(true)
    if (editingId) {
      const { error: updateError } = await updateEvent(editingId, payload)
      if (updateError) {
        setModalError(updateError.message || 'Failed to update event.')
        setSaving(false)
        return
      }
      if (originalImageUrl && originalImageUrl !== payload.image_url) {
        await removeStorageImageByUrl(originalImageUrl, EVENT_IMAGES_BUCKET)
      }
      setSuccess('Event updated successfully.')
    } else {
      const { error: createError } = await createEvent(payload)
      if (createError) {
        setModalError(createError.message || 'Failed to create event.')
        setSaving(false)
        return
      }
      setSuccess('Event created successfully.')
    }

    setSaving(false)
    closeForm({ keepSavedUrl: payload.image_url || '' })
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
    setSuccess(nextStatus === 'published' ? 'Event published.' : 'Event moved to draft.')
  }

  const handleDelete = async (id) => {
    setError('')
    setSuccess('')
    const targetEvent = events.find((item) => item.id === id)
    const { error: deleteError } = await deleteEvent(id)
    if (deleteError) {
      setError(deleteError.message || 'Failed to delete event.')
      return
    }
    if (targetEvent?.image_url) {
      await removeStorageImageByUrl(targetEvent.image_url, EVENT_IMAGES_BUCKET)
    }
    setEvents((prev) => prev.filter((item) => item.id !== id))
    setConfirmDeleteId(null)
    setSuccess('Event deleted.')
  }

  const handleMigrateLegacy = async () => {
    setError('')
    setSuccess('')
    setMigrating(true)
    const { insertedCount, skippedCount, error: migrateError } = await migrateLegacyEvents()
    setMigrating(false)

    if (migrateError) {
      setError(migrateError.message || 'Failed to migrate website events.')
      return
    }

    if (insertedCount === 0) {
      setSuccess(`All ${skippedCount} existing website events are already in Supabase.`)
    } else {
      setSuccess(
        `Migrated ${insertedCount} website event${insertedCount === 1 ? '' : 's'} to Supabase (${skippedCount} already existed).`
      )
      await loadEvents()
    }
  }

  const handleMigrateEventImages = async () => {
    setError('')
    setSuccess('')
    setMigratingImages(true)
    setMigrationProgress({ current: 0, total: localEventImagesCount, title: '' })
    const result = await migrateEventImagesToStorage((prog) => setMigrationProgress(prog))
    setMigratingImages(false)
    setMigrationProgress(null)

    if (result.errors.length > 0) {
      setError(`Event image migration encountered errors: ${result.errors.join(' | ')}`)
    }
    if (result.migrated > 0) {
      setSuccess(
        `Migrated ${result.migrated} of ${result.total} event image${result.total === 1 ? '' : 's'} to Supabase Storage ("event-images").`
      )
      await loadEvents()
    } else if (result.errors.length === 0) {
      setSuccess('All existing event images already use Supabase Storage.')
    }
  }

  const existingTitles = new Set(
    events.map((item) => `${(item.title || '').trim().toLowerCase()}::${item.event_date || ''}`)
  )
  const missingLegacyCount = LEGACY_WEBSITE_EVENTS.filter(
    (item) => !existingTitles.has(`${item.title.trim().toLowerCase()}::${item.event_date}`)
  ).length

  const localEventImagesCount = events.filter(
    (ev) => ev.image_url && !isSupabaseStorageUrl(ev.image_url, EVENT_IMAGES_BUCKET) && ev.image_url.startsWith('/assets/events/')
  ).length

  const activePreviewUrl = previewObjectUrl || formData.image_url

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white" style={{ fontFamily: 'var(--font-heading)' }}>
            Events
          </h1>
          <p className="text-sm text-white/55 mt-1">
            Add, edit, publish, or remove club events displayed on the public website.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {localEventImagesCount > 0 && (
            <button
              type="button"
              onClick={handleMigrateEventImages}
              disabled={migratingImages}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#121212] border border-[#F05A42]/45 hover:bg-[#F05A42]/10 text-white text-sm font-medium transition-colors disabled:opacity-60"
            >
              {migratingImages ? (
                <Loader2 size={15} className="animate-spin text-[#F05A42]" aria-hidden="true" />
              ) : (
                <CloudUpload size={15} className="text-[#F05A42]" aria-hidden="true" />
              )}
              <span>
                {migratingImages && migrationProgress
                  ? `Migrating ${migrationProgress.current}/${migrationProgress.total}...`
                  : `Migrate Images to Storage (${localEventImagesCount})`}
              </span>
            </button>
          )}

          {missingLegacyCount > 0 && (
            <button
              type="button"
              onClick={handleMigrateLegacy}
              disabled={migrating}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#121212] border border-white/15 hover:border-[#F05A42]/50 text-white text-sm font-medium transition-colors disabled:opacity-60"
            >
              {migrating ? (
                <Loader2 size={15} className="animate-spin text-[#F05A42]" aria-hidden="true" />
              ) : (
                <Download size={15} className="text-[#F05A42]" aria-hidden="true" />
              )}
              <span>Import Website Events ({missingLegacyCount})</span>
            </button>
          )}

          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#F05A42] hover:bg-[#D84932] text-white text-sm font-semibold transition-colors"
          >
            <Plus size={16} aria-hidden="true" />
            <span>Add Event</span>
          </button>
        </div>
      </div>

      {/* Feedback Alerts */}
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

      {/* Events List */}
      <div className="bg-[#121212] border border-white/[0.08] rounded-xl overflow-hidden">
        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-white/55">
            <Loader2 size={18} className="animate-spin text-[#F05A42]" />
            <span>Loading events...</span>
          </div>
        ) : events.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-3">
            <p className="text-sm text-white/60">
              No events found yet. Add a new event or import the existing club website events.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={openCreateForm}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F05A42] hover:bg-[#D84932] text-white text-sm font-semibold transition-colors"
              >
                <Plus size={15} aria-hidden="true" />
                <span>Add Event</span>
              </button>
              <button
                type="button"
                onClick={handleMigrateLegacy}
                disabled={migrating}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/[0.06] hover:bg-white/10 text-white text-sm font-medium transition-colors disabled:opacity-60"
              >
                <Download size={15} className="text-[#F05A42]" aria-hidden="true" />
                <span>Import Existing Website Events</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[11px] uppercase tracking-wider text-white/50">
                    <th className="py-3 px-4 font-semibold">Event</th>
                    <th className="py-3 px-4 font-semibold whitespace-nowrap">Date</th>
                    <th className="py-3 px-4 font-semibold">Location</th>
                    <th className="py-3 px-4 font-semibold">Registration</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-sm">
                  {events.map((event) => {
                    const isPublished = (event.status || '').toLowerCase() === 'published'
                    return (
                      <tr key={event.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3 min-w-0">
                            {event.image_url ? (
                              <img
                                src={event.image_url}
                                alt={event.title}
                                className="w-11 h-11 rounded-md object-cover border border-white/10 flex-shrink-0 bg-[#0A0A0A]"
                              />
                            ) : (
                              <div className="w-11 h-11 rounded-md border border-white/10 bg-[#0A0A0A] flex items-center justify-center flex-shrink-0">
                                <ImageIcon size={15} className="text-white/30" aria-hidden="true" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold text-white truncate max-w-[260px]">
                                {event.title}
                              </p>
                              {event.description && (
                                <p className="text-xs text-white/50 truncate max-w-[260px] mt-0.5">
                                  {event.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-white/75 whitespace-nowrap">
                          {formatEventDate(event.event_date)}
                        </td>
                        <td className="py-3.5 px-4 text-white/70 max-w-[200px] truncate">
                          {event.location || '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          {event.registration_url ? (
                            <a
                              href={event.registration_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#F05A42] hover:underline"
                            >
                              <span>Form Link</span>
                              <ExternalLink size={12} aria-hidden="true" />
                            </a>
                          ) : (
                            <span className="text-xs text-white/40">Not set</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(event)}
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border transition-colors ${
                              isPublished
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                                : 'bg-white/[0.06] text-white/70 border-white/15 hover:bg-white/10'
                            }`}
                            title="Click to toggle Draft / Published"
                          >
                            {isPublished ? 'Published' : 'Draft'}
                          </button>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEditForm(event)}
                              className="p-2 rounded-lg text-white/65 hover:text-white hover:bg-white/[0.08] transition-colors"
                              aria-label={`Edit ${event.title}`}
                            >
                              <Pencil size={15} />
                            </button>

                            {confirmDeleteId === event.id ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleDelete(event.id)}
                                  className="px-2.5 py-1 rounded text-xs font-semibold bg-red-500 text-white hover:bg-red-600"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 rounded text-xs text-white/70 hover:text-white"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(event.id)}
                                className="p-2 rounded-lg text-white/65 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                                aria-label={`Delete ${event.title}`}
                              >
                                <Trash2 size={15} />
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

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-white/[0.06]">
              {events.map((event) => {
                const isPublished = (event.status || '').toLowerCase() === 'published'
                return (
                  <div key={event.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        {event.image_url ? (
                          <img
                            src={event.image_url}
                            alt={event.title}
                            className="w-12 h-12 rounded-md object-cover border border-white/10 flex-shrink-0 bg-[#0A0A0A]"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-md border border-white/10 bg-[#0A0A0A] flex items-center justify-center flex-shrink-0">
                            <ImageIcon size={16} className="text-white/30" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-white">{event.title}</h3>
                          <p className="text-xs text-white/55 mt-0.5">
                            {formatEventDate(event.event_date)}
                            {event.location ? ` · ${event.location}` : ''}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(event)}
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border flex-shrink-0 ${
                          isPublished
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : 'bg-white/[0.06] text-white/70 border-white/15'
                        }`}
                      >
                        {isPublished ? 'Published' : 'Draft'}
                      </button>
                    </div>

                    {event.description && (
                      <p className="text-xs text-white/60 line-clamp-2">{event.description}</p>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div>
                        {event.registration_url && (
                          <a
                            href={event.registration_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#F05A42] hover:underline"
                          >
                            <span>Registration Link</span>
                            <ExternalLink size={12} aria-hidden="true" />
                          </a>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditForm(event)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-white/[0.06] hover:bg-white/10"
                        >
                          <Pencil size={13} />
                          <span>Edit</span>
                        </button>
                        {confirmDeleteId === event.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDelete(event.id)}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-500 text-white"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1.5 text-xs text-white/60"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(event.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-300 bg-red-500/10 hover:bg-red-500/20"
                          >
                            <Trash2 size={13} />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>

      {/* Add / Edit Event Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving && !uploadingImage) {
              closeForm()
            }
          }}
        >
          <div className="w-full max-w-2xl bg-[#121212] border border-white/[0.12] rounded-2xl shadow-2xl overflow-hidden my-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
              <h2
                id="event-modal-title"
                className="text-lg font-semibold text-white"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                {editingId ? 'Edit Event' : 'Add Event'}
              </h2>
              <button
                type="button"
                onClick={closeForm}
                disabled={saving || uploadingImage}
                className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/[0.08] disabled:opacity-50"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={(e) => handleSubmit(e)} className="p-5 space-y-4 max-h-[80dvh] overflow-y-auto">
              {modalError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-500/10 border border-red-500/25 flex items-start gap-2 text-xs text-red-300"
                >
                  <AlertCircle size={15} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="event-title" className="block text-xs font-medium text-white/75 mb-1.5">
                    Event Title *
                  </label>
                  <input
                    id="event-title"
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g., UiPath Automation Workshop"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0A0A0A] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#F05A42]"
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
                    onChange={(e) => setFormData((prev) => ({ ...prev, event_date: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0A0A0A] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F05A42]"
                  />
                </div>

                <div>
                  <label htmlFor="event-location" className="block text-xs font-medium text-white/75 mb-1.5">
                    Location
                  </label>
                  <input
                    id="event-location"
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData((prev) => ({ ...prev, location: e.target.value }))}
                    placeholder="e.g., Sri Sairam Engineering College"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0A0A0A] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#F05A42]"
                  />
                </div>

                {/* Event Image Upload + Preview */}
                <div className="sm:col-span-2 space-y-2.5">
                  <span className="block text-xs font-medium text-white/75">Event Image</span>

                  <div className="flex flex-col sm:flex-row gap-3 items-start">
                    <div className="w-full sm:w-36 h-24 rounded-lg border border-white/15 bg-[#0A0A0A] overflow-hidden flex items-center justify-center flex-shrink-0">
                      {activePreviewUrl ? (
                        <img
                          src={activePreviewUrl}
                          alt="Event preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-1 text-white/35 text-[11px]">
                          <ImageIcon size={18} aria-hidden="true" />
                          <span>No image</span>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 w-full space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <label
                          htmlFor="event-image-file"
                          className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.06] hover:bg-white/10 border border-white/15 text-xs font-medium text-white cursor-pointer transition-colors ${
                            uploadingImage ? 'opacity-60 pointer-events-none' : ''
                          }`}
                        >
                          {uploadingImage ? (
                            <Loader2 size={14} className="animate-spin text-[#F05A42]" />
                          ) : (
                            <Upload size={14} className="text-[#F05A42]" aria-hidden="true" />
                          )}
                          <span>
                            {uploadingImage
                              ? 'Uploading to Storage...'
                              : formData.image_url
                              ? 'Replace Image'
                              : 'Upload Image'}
                          </span>
                          <input
                            id="event-image-file"
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                            onChange={handleImageFileChange}
                            className="sr-only"
                          />
                        </label>

                        {activePreviewUrl && (
                          <button
                            type="button"
                            onClick={handleClearImage}
                            disabled={uploadingImage}
                            className="px-3 py-2 rounded-lg bg-white/[0.04] hover:bg-red-500/15 text-xs text-white/70 hover:text-red-300 border border-white/10 transition-colors"
                          >
                            Remove Image
                          </button>
                        )}
                      </div>

                      {uploadingImage && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-white/65">
                            <span>Uploading to Supabase Storage...</span>
                            <span className="tabular-nums">{uploadProgress}%</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                            <div
                              className="h-full bg-[#F05A42] transition-all duration-200"
                              style={{ width: `${uploadProgress}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {uploadNotice && !uploadingImage && (
                        <p className="text-[11px] text-emerald-300">{uploadNotice}</p>
                      )}

                      <p className="text-[11px] text-white/45">
                        Accepted: JPG, JPEG, PNG, WebP (max 5 MB).
                      </p>

                      <input
                        id="event-image-url"
                        type="text"
                        value={formData.image_url}
                        onChange={(e) => setFormData((prev) => ({ ...prev, image_url: e.target.value }))}
                        placeholder="Uploaded Storage URL or /assets/events/... path"
                        aria-label="Event Image URL"
                        className="w-full px-3 py-2 rounded-lg bg-[#0A0A0A] border border-white/15 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#F05A42]"
                      />
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="event-reg-url" className="block text-xs font-medium text-white/75 mb-1.5">
                    Registration URL
                  </label>
                  <input
                    id="event-reg-url"
                    type="url"
                    value={formData.registration_url}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, registration_url: e.target.value }))
                    }
                    placeholder="https://forms.gle/..."
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0A0A0A] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#F05A42]"
                  />
                </div>

                <div>
                  <label htmlFor="event-status" className="block text-xs font-medium text-white/75 mb-1.5">
                    Status
                  </label>
                  <select
                    id="event-status"
                    value={formData.status}
                    onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0A0A0A] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F05A42]"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="event-desc" className="block text-xs font-medium text-white/75 mb-1.5">
                    Description
                  </label>
                  <textarea
                    id="event-desc"
                    rows={4}
                    value={formData.description}
                    onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Event overview and key highlights..."
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0A0A0A] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#F05A42]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving || uploadingImage}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-white/75 hover:text-white bg-white/[0.06] hover:bg-white/10 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving || uploadingImage}
                  onClick={() => handleSubmit(null, 'draft')}
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-white/[0.08] hover:bg-white/15 border border-white/15 transition-colors disabled:opacity-60"
                >
                  Save as Draft
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingImage}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-[#F05A42] hover:bg-[#D84932] text-white transition-colors disabled:opacity-60"
                >
                  {saving && <Loader2 size={15} className="animate-spin" />}
                  <span>{editingId ? 'Save Changes' : 'Save Event'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
