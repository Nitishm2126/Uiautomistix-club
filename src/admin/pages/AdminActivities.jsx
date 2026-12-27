import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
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
  Award,
  Sparkles,
  Cpu,
  Rocket,
  Play,
  ArrowLeft,
  ArrowRight,
  Save,
  Link2,
  Calendar,
  MapPin,
} from 'lucide-react'
import {
  getAllActivities,
  createActivity,
  updateActivity,
  deleteActivity,
  migrateLegacyActivities,
  migrateActivityImagesToStorage,
  syncEventsIntoActivities,
  isUpcomingActivity,
  hasConsolidationColumns,
} from '../../services/activitiesService'
import {
  ACTIVITY_IMAGES_BUCKET,
  uploadActivityImage,
  removeStorageImageByUrl,
  isSupabaseStorageUrl,
} from '../../services/storageService'
import {
  LEGACY_ACTIVITIES,
  ACTIVITY_ICON_OPTIONS,
  ACTIVITY_CATEGORIES,
} from '../../data/legacyActivitiesMigration'

const ICON_COMPONENTS = {
  award: Award,
  sparkles: Sparkles,
  cpu: Cpu,
  rocket: Rocket,
  play: Play,
}

function getDefaultForm(nextOrder = 1) {
  return {
    title: '',
    detail_title: '',
    year: new Date().getFullYear(),
    activity_date: '',
    date_label: '',
    venue: '',
    category: 'Workshop',
    icon: 'award',
    description: '',
    external_url: '',
    registration_url: '',
    program_status: 'auto',
    display_order: nextOrder,
    is_published: true,
    image_urls: [],
  }
}

function buildActivityKey(item) {
  return `${Number(item.year) || 0}::${(item.title || '').trim().toLowerCase()}`
}

export default function AdminActivities() {
  const location = useLocation()
  const [activities, setActivities] = useState([])
  const [yearFilter, setYearFilter] = useState('all')
  const [viewMode, setViewMode] = useState('programs') // 'programs' | 'registrations'
  const [regDrafts, setRegDrafts] = useState({})
  const [savingRegId, setSavingRegId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadNotice, setUploadNotice] = useState('')
  const [migrating, setMigrating] = useState(false)
  const [migratingImages, setMigratingImages] = useState(false)
  const [syncingEvents, setSyncingEvents] = useState(false)
  const [migrationProgress, setMigrationProgress] = useState(null)

  const [error, setError] = useState('')
  const [modalError, setModalError] = useState('')
  const [success, setSuccess] = useState('')

  const [formOpen, setFormOpen] = useState(() => Boolean(location.state?.openCreate))
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState(() => getDefaultForm(1))
  const [editingSource, setEditingSource] = useState(null)
  const [manualImageInput, setManualImageInput] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const stagedUploadsRef = useRef([])

  const buildDraftsMap = (rows) => {
    const drafts = {}
    ;(rows || []).forEach((row) => {
      drafts[row.id] = row.registration_url || ''
    })
    return drafts
  }

  const loadActivities = async () => {
    setLoading(true)
    setError('')
    const { data, error: fetchError } = await getAllActivities()
    if (fetchError) {
      setError(
        fetchError.code === 'PGRST205'
          ? 'Table "public.activities" does not exist yet. Run supabase/activities_setup.sql in your Supabase SQL Editor.'
          : fetchError.message || 'Failed to load activities.'
      )
    } else {
      const list = data || []
      setActivities(list)
      setRegDrafts(buildDraftsMap(list))
    }
    setLoading(false)
  }

  useEffect(() => {
    let active = true
    async function init() {
      const { data, error: fetchError } = await getAllActivities()
      if (!active) return
      if (fetchError) {
        setError(
          fetchError.code === 'PGRST205'
            ? 'Table "public.activities" does not exist yet. Run supabase/activities_setup.sql in your Supabase SQL Editor.'
            : fetchError.message || 'Failed to load activities.'
        )
      } else {
        const list = data || []
        setActivities(list)
        setRegDrafts(buildDraftsMap(list))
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
        const pending = stagedUploadsRef.current
        stagedUploadsRef.current = []
        pending.forEach((url) => {
          removeStorageImageByUrl(url, ACTIVITY_IMAGES_BUCKET)
        })
        setFormOpen(false)
        setEditingId(null)
        setEditingSource(null)
        setManualImageInput('')
        setUploadProgress(0)
        setUploadNotice('')
        setModalError('')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [formOpen, saving, uploadingImage])

  const getNextOrderForYear = (yr) => {
    const numYear = Number(yr) || new Date().getFullYear()
    const inYear = activities.filter((a) => Number(a.year) === numYear)
    if (inYear.length === 0) return 1
    return Math.max(...inYear.map((a) => Number(a.display_order) || 0)) + 1
  }

  const openCreateForm = () => {
    stagedUploadsRef.current = []
    const defaultYear =
      yearFilter === 'all' || yearFilter === 'upcoming' || yearFilter === 'completed'
        ? new Date().getFullYear()
        : Number(yearFilter)
    setEditingId(null)
    setEditingSource(null)
    setFormData({
      ...getDefaultForm(getNextOrderForYear(defaultYear)),
      year: defaultYear,
      program_status: yearFilter === 'upcoming' ? 'upcoming' : 'auto',
    })
    setManualImageInput('')
    setUploadProgress(0)
    setUploadNotice('')
    setModalError('')
    setError('')
    setSuccess('')
    setFormOpen(true)
  }

  const openEditForm = (item) => {
    stagedUploadsRef.current = []
    setEditingId(item.id)
    setEditingSource(item)
    setFormData({
      title: item.title || '',
      detail_title: item.detail_title || '',
      year: item.year || new Date().getFullYear(),
      activity_date: item.activity_date || '',
      date_label: item.date_label || '',
      venue: item.venue || '',
      category: item.category || '',
      icon: item.icon || 'award',
      description: item.description || '',
      external_url: item.external_url || '',
      registration_url: item.registration_url || '',
      program_status: item.program_status || 'auto',
      display_order: Number.isFinite(Number(item.display_order)) ? Number(item.display_order) : 1,
      is_published: item.is_published !== false,
      image_urls: Array.isArray(item.image_urls) ? [...item.image_urls] : [],
    })
    setManualImageInput('')
    setUploadProgress(0)
    setUploadNotice('')
    setModalError('')
    setError('')
    setSuccess('')
    setFormOpen(true)
  }

  const closeForm = ({ keepUrls = [] } = {}) => {
    const keepSet = new Set(keepUrls)
    const unusedUrls = stagedUploadsRef.current.filter((u) => u && !keepSet.has(u))
    stagedUploadsRef.current = []
    unusedUrls.forEach((url) => {
      removeStorageImageByUrl(url, ACTIVITY_IMAGES_BUCKET)
    })
    setFormOpen(false)
    setEditingId(null)
    setEditingSource(null)
    setManualImageInput('')
    setUploadProgress(0)
    setUploadNotice('')
    setModalError('')
  }

  const handleImageFilesChange = async (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (files.length === 0) return

    setModalError('')
    setUploadNotice('')
    setUploadingImage(true)
    setUploadProgress(5)

    const uploadedUrls = []
    for (let i = 0; i < files.length; i += 1) {
      const file = files[i]
      const { url, error: uploadError } = await uploadActivityImage(file, {
        onProgress: (pct) => {
          const overall = Math.round(((i + pct / 100) / files.length) * 100)
          setUploadProgress(overall)
        },
      })
      if (uploadError) {
        setUploadingImage(false)
        setUploadProgress(0)
        setModalError(
          uploadError.message ||
            'Activity image upload failed. Ensure the "activity-images" storage bucket and admin policies exist.'
        )
        return
      }
      if (url) uploadedUrls.push(url)
    }

    setUploadingImage(false)
    if (uploadedUrls.length > 0) {
      stagedUploadsRef.current = [...stagedUploadsRef.current, ...uploadedUrls]
      setFormData((prev) => ({
        ...prev,
        image_urls: [...prev.image_urls, ...uploadedUrls],
      }))
      setUploadNotice(
        `Uploaded ${uploadedUrls.length} image${uploadedUrls.length === 1 ? '' : 's'} to Supabase Storage. Save changes to apply.`
      )
    }
  }

  const handleAddImageUrl = () => {
    const trimmed = manualImageInput.trim()
    if (!trimmed) return
    setFormData((prev) => ({
      ...prev,
      image_urls: prev.image_urls.includes(trimmed) ? prev.image_urls : [...prev.image_urls, trimmed],
    }))
    setManualImageInput('')
  }

  const handleMoveImage = (index, delta) => {
    setFormData((prev) => {
      const target = index + delta
      if (target < 0 || target >= prev.image_urls.length) return prev
      const next = [...prev.image_urls]
      const [moved] = next.splice(index, 1)
      next.splice(target, 0, moved)
      return { ...prev, image_urls: next }
    })
  }

  const handleRemoveImage = (index) => {
    setFormData((prev) => ({
      ...prev,
      image_urls: prev.image_urls.filter((_, idx) => idx !== index),
    }))
  }

  const handleSubmit = async (e, overridePublish) => {
    e?.preventDefault()
    setModalError('')
    setError('')
    setSuccess('')

    const title = formData.title.trim()
    const year = Number.parseInt(String(formData.year), 10)
    if (!title) {
      setModalError('Activity Title is required.')
      return
    }
    if (!Number.isFinite(year) || year < 2000 || year > 2100) {
      setModalError('Please enter a valid 4-digit Year (2000–2100).')
      return
    }
    if (uploadingImage) {
      setModalError('Please wait for the image upload to finish.')
      return
    }

    const externalUrl = formData.external_url.trim()
    if (externalUrl && !/^https?:\/\//i.test(externalUrl)) {
      setModalError('External Link URL must start with http:// or https://')
      return
    }

    const registrationUrl = formData.registration_url.trim()
    if (registrationUrl && !/^https?:\/\//i.test(registrationUrl)) {
      setModalError('Registration URL must start with http:// or https://')
      return
    }

    const trimmedDesc = formData.description.trim()
    const parsedOrder = Number.parseInt(String(formData.display_order), 10)
    const displayOrder = Number.isFinite(parsedOrder) && parsedOrder >= 0 ? parsedOrder : 1
    const isPublished =
      typeof overridePublish === 'boolean' ? overridePublish : Boolean(formData.is_published)

    const preserveSegments =
      editingSource &&
      trimmedDesc === (editingSource.description || '').trim() &&
      Array.isArray(editingSource.description_segments)
        ? editingSource.description_segments
        : null

    const cleanImages = formData.image_urls.map((u) => u.trim()).filter(Boolean)

    const payload = {
      title,
      detail_title: formData.detail_title.trim() || null,
      year,
      activity_date: formData.activity_date || null,
      date_label: formData.date_label.trim() || null,
      venue: formData.venue.trim() || null,
      category: formData.category.trim() || null,
      icon: formData.icon || 'award',
      description: trimmedDesc,
      description_segments: preserveSegments,
      image_urls: cleanImages,
      external_url: externalUrl || null,
      registration_url: registrationUrl || null,
      program_status: formData.program_status || 'auto',
      display_order: displayOrder,
      is_published: isPublished,
    }

    setSaving(true)
    if (editingId) {
      const { error: updateError } = await updateActivity(editingId, payload)
      if (updateError) {
        setModalError(updateError.message || 'Failed to update activity.')
        setSaving(false)
        return
      }
      const nextSet = new Set(cleanImages)
      const removedOrigUrls = (editingSource?.image_urls || []).filter((u) => u && !nextSet.has(u))
      for (const oldUrl of removedOrigUrls) {
        await removeStorageImageByUrl(oldUrl, ACTIVITY_IMAGES_BUCKET)
      }
      setSuccess('Activity updated successfully.')
    } else {
      const { error: createError } = await createActivity(payload)
      if (createError) {
        setModalError(createError.message || 'Failed to create activity.')
        setSaving(false)
        return
      }
      setSuccess('Activity created successfully.')
    }

    setSaving(false)
    closeForm({ keepUrls: cleanImages })
    await loadActivities()
  }

  const handleTogglePublished = async (item) => {
    setError('')
    setSuccess('')
    const nextPublished = !item.is_published
    const { error: updateError } = await updateActivity(item.id, { is_published: nextPublished })
    if (updateError) {
      setError(updateError.message || 'Failed to update publication status.')
      return
    }
    setActivities((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, is_published: nextPublished } : row))
    )
    setSuccess(
      nextPublished
        ? `"${item.title}" published on the Activities timeline.`
        : `"${item.title}" moved to draft.`
    )
  }

  const handleDelete = async (id) => {
    setError('')
    setSuccess('')
    const target = activities.find((row) => row.id === id)
    const { error: deleteError } = await deleteActivity(id)
    if (deleteError) {
      setError(deleteError.message || 'Failed to delete activity.')
      return
    }
    for (const url of target?.image_urls || []) {
      await removeStorageImageByUrl(url, ACTIVITY_IMAGES_BUCKET)
    }
    setActivities((prev) => prev.filter((row) => row.id !== id))
    setConfirmDeleteId(null)
    setSuccess('Activity deleted.')
  }

  const handleMigrateLegacy = async () => {
    setError('')
    setSuccess('')
    setMigrating(true)
    const { insertedCount, skippedCount, error: migrateError } = await migrateLegacyActivities()
    setMigrating(false)

    if (migrateError) {
      setError(
        migrateError.code === 'PGRST205'
          ? 'Table "public.activities" does not exist yet. Run supabase/activities_setup.sql in your Supabase SQL Editor first.'
          : migrateError.message || 'Failed to import existing activities.'
      )
      return
    }

    if (insertedCount === 0) {
      setSuccess(`All ${skippedCount} existing website activities are already in Supabase.`)
    } else {
      setSuccess(
        `Imported ${insertedCount} existing website activit${insertedCount === 1 ? 'y' : 'ies'} into Supabase (${skippedCount} already existed).`
      )
      await loadActivities()
    }
  }

  const handleMigrateActivityImages = async () => {
    setError('')
    setSuccess('')
    setMigratingImages(true)
    setMigrationProgress({ current: 0, total: localImageActivitiesCount, title: '' })
    const result = await migrateActivityImagesToStorage((prog) => setMigrationProgress(prog))
    setMigratingImages(false)
    setMigrationProgress(null)

    if (result.errors.length > 0) {
      setError(`Activity image migration encountered errors: ${result.errors.join(' | ')}`)
    }
    if (result.migrated > 0) {
      setSuccess(
        `Migrated images for ${result.migrated} of ${result.total} activit${result.total === 1 ? 'y' : 'ies'} to Supabase Storage ("activity-images").`
      )
      await loadActivities()
    } else if (result.errors.length === 0) {
      setSuccess('All activity images already use Supabase Storage.')
    }
  }

  const handleSyncFromEvents = async () => {
    setError('')
    setSuccess('')
    setSyncingEvents(true)
    const { insertedCount, updatedCount, skippedCount, error: syncErr } =
      await syncEventsIntoActivities()
    setSyncingEvents(false)

    if (syncErr) {
      setError(syncErr.message || 'Failed to sync records from public.events.')
      return
    }

    if (insertedCount === 0 && updatedCount === 0) {
      setSuccess(`All ${skippedCount} records from public.events are already synced in Activities.`)
    } else {
      setSuccess(
        `Synced public.events into Activities (${insertedCount} added, ${updatedCount} venues/links enriched, ${skippedCount} unchanged).`
      )
      await loadActivities()
    }
  }

  const handleSaveRegUrl = async (activity) => {
    setError('')
    setSuccess('')
    const nextUrl = (regDrafts[activity.id] || '').trim()

    if (nextUrl && !/^https?:\/\//i.test(nextUrl)) {
      setError(`Registration URL for "${activity.title}" must start with http:// or https://`)
      return
    }

    setSavingRegId(activity.id)
    const { error: updErr } = await updateActivity(activity.id, {
      registration_url: nextUrl || null,
    })
    setSavingRegId(null)

    if (updErr) {
      setError(updErr.message || 'Failed to save registration URL.')
      return
    }

    setActivities((prev) =>
      prev.map((row) =>
        row.id === activity.id ? { ...row, registration_url: nextUrl || null } : row
      )
    )
    setSuccess(`Registration link updated for "${activity.title}".`)
  }

  const existingKeys = new Set(activities.map(buildActivityKey))
  const missingLegacyCount = LEGACY_ACTIVITIES.filter(
    (item) => !existingKeys.has(buildActivityKey(item))
  ).length

  const supportsConsolidation = hasConsolidationColumns(activities)
  const upcomingCount = activities.filter((item) => isUpcomingActivity(item)).length
  const configuredRegCount = activities.filter((item) => Boolean(item.registration_url?.trim())).length

  const localImageActivitiesCount = activities.filter((row) =>
    Array.isArray(row.image_urls)
      ? row.image_urls.some((u) => u && !isSupabaseStorageUrl(u, ACTIVITY_IMAGES_BUCKET) && u.startsWith('/assets/'))
      : false
  ).length

  const availableYears = [...new Set(activities.map((a) => Number(a.year)).filter(Boolean))].sort(
    (a, b) => a - b
  )

  const filteredActivities = activities.filter((item) => {
    if (yearFilter === 'upcoming') return isUpcomingActivity(item)
    if (yearFilter === 'completed') return !isUpcomingActivity(item)
    if (yearFilter !== 'all') return Number(item.year) === Number(yearFilter)
    return true
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1>Activities</h1>
          <p className="text-sm text-[var(--admin-text-secondary)] mt-1">
            Unified hub for all workshops, hackathons, events, upcoming sessions, registration links,
            and timeline modals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleSyncFromEvents}
            disabled={syncingEvents}
            className="px-3.5 py-2.5 text-sm admin-btn-secondary disabled:opacity-60"
            title="Sync any missing venues or events from legacy public.events table"
          >
            {syncingEvents ? (
              <Loader2 size={15} className="animate-spin text-[#F05A42]" aria-hidden="true" />
            ) : (
              <Download size={15} className="text-[#F05A42]" aria-hidden="true" />
            )}
            <span>Sync Legacy Events</span>
          </button>
          {localImageActivitiesCount > 0 && (
            <button
              type="button"
              onClick={handleMigrateActivityImages}
              disabled={migratingImages}
              className="px-3.5 py-2.5 text-sm admin-btn-secondary border-[var(--admin-accent-border)] disabled:opacity-60"
            >
              {migratingImages ? (
                <Loader2 size={15} className="animate-spin text-[#F05A42]" aria-hidden="true" />
              ) : (
                <CloudUpload size={15} className="text-[#F05A42]" aria-hidden="true" />
              )}
              <span>
                {migratingImages && migrationProgress
                  ? `Migrating ${migrationProgress.current}/${migrationProgress.total}...`
                  : `Migrate Images to Storage (${localImageActivitiesCount})`}
              </span>
            </button>
          )}

          {missingLegacyCount > 0 && (
            <button
              type="button"
              onClick={handleMigrateLegacy}
              disabled={migrating}
              className="px-3.5 py-2.5 text-sm admin-btn-secondary disabled:opacity-60"
            >
              {migrating ? (
                <Loader2 size={15} className="animate-spin text-[#F05A42]" aria-hidden="true" />
              ) : (
                <Download size={15} className="text-[#F05A42]" aria-hidden="true" />
              )}
              <span>Import Website Activities ({missingLegacyCount})</span>
            </button>
          )}

          <button
            type="button"
            onClick={openCreateForm}
            className="px-4 py-2.5 text-sm admin-btn-primary"
          >
            <Plus size={16} aria-hidden="true" />
            <span>Add Activity</span>
          </button>
        </div>
      </div>

      {/* Schema Consolidation Setup Reminder (when registration_url/program_status not added yet) */}
      {!loading && !supportsConsolidation && (
        <div role="status" className="admin-card p-4 flex items-start gap-3 text-xs text-[var(--admin-text-secondary)] border-[var(--admin-accent-border)]">
          <AlertCircle size={16} className="text-[#F05A42] flex-shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            Run <code className="px-1.5 py-0.5 rounded bg-black/20">supabase/activities_consolidation_setup.sql</code> in
            your Supabase SQL Editor to enable <code className="px-1 py-0.5 rounded bg-black/20">registration_url</code> and{' '}
            <code className="px-1 py-0.5 rounded bg-black/20">program_status</code> (Upcoming/Completed) columns on{' '}
            <code className="px-1 py-0.5 rounded bg-black/20">public.activities</code>.
          </p>
        </div>
      )}

      {/* Workspace Mode & Year Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter activities by view, status, or year"
          className="admin-card inline-flex flex-wrap items-center gap-1 p-1 rounded-xl"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'programs' && yearFilter === 'all'}
            onClick={() => {
              setViewMode('programs')
              setYearFilter('all')
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 ${
              viewMode === 'programs' && yearFilter === 'all'
                ? 'bg-[#F05A42] text-white'
                : 'text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)]'
            }`}
          >
            All ({activities.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'programs' && yearFilter === 'upcoming'}
            onClick={() => {
              setViewMode('programs')
              setYearFilter('upcoming')
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 ${
              viewMode === 'programs' && yearFilter === 'upcoming'
                ? 'bg-[#F05A42] text-white'
                : 'text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)]'
            }`}
          >
            Upcoming ({upcomingCount})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'programs' && yearFilter === 'completed'}
            onClick={() => {
              setViewMode('programs')
              setYearFilter('completed')
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 ${
              viewMode === 'programs' && yearFilter === 'completed'
                ? 'bg-[#F05A42] text-white'
                : 'text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)]'
            }`}
          >
            Completed ({activities.length - upcomingCount})
          </button>

          {availableYears.map((yr) => {
            const count = activities.filter((a) => Number(a.year) === yr).length
            const active = viewMode === 'programs' && String(yearFilter) === String(yr)
            return (
              <button
                key={yr}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setViewMode('programs')
                  setYearFilter(String(yr))
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium tabular-nums transition-colors duration-150 ${
                  active
                    ? 'bg-[#F05A42] text-white'
                    : 'text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)]'
                }`}
              >
                {yr} ({count})
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => setViewMode((m) => (m === 'registrations' ? 'programs' : 'registrations'))}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors self-start lg:self-auto ${
            viewMode === 'registrations'
              ? 'bg-[#F05A42] border-[#F05A42] text-white'
              : 'admin-card text-[var(--admin-text)] hover:border-[var(--admin-accent-border)]'
          }`}
        >
          <Link2 size={14} aria-hidden="true" />
          <span>Registration Links ({configuredRegCount})</span>
        </button>
      </div>

      {/* Alerts */}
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

      {/* Inline Activity Registration Links Manager View */}
      {viewMode === 'registrations' ? (
        <div className="admin-card overflow-hidden">
          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-[var(--admin-text-secondary)]">
              <Loader2 size={18} className="animate-spin text-[#F05A42]" />
              <span>Loading activity registration links...</span>
            </div>
          ) : activities.length === 0 ? (
            <div className="py-12 px-6 text-center text-sm text-[var(--admin-text-secondary)]">
              No activities available yet.
            </div>
          ) : (
            <div className="divide-y divide-[var(--admin-divider)]">
              {activities.map((item) => {
                const draft = regDrafts[item.id] ?? ''
                const saved = item.registration_url || ''
                const isDirty = draft.trim() !== saved.trim()
                const upcoming = isUpcomingActivity(item)

                return (
                  <div
                    key={item.id}
                    className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[var(--admin-surface-hover)]/45 transition-colors"
                  >
                    <div className="space-y-1 min-w-0 lg:max-w-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[11px] font-semibold tabular-nums admin-badge-accent">
                          {item.year}
                        </span>
                        <h3 className="text-sm font-semibold text-[var(--admin-text)]">
                          {item.title}
                        </h3>
                        {upcoming && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F05A42]/15 text-[#F05A42] border border-[#F05A42]/30">
                            Upcoming
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--admin-text-muted)]">
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={12} className="text-[#F05A42]" aria-hidden="true" />
                          {item.date_label || item.activity_date || 'Date TBA'}
                        </span>
                        {item.venue && (
                          <span className="inline-flex items-center gap-1 truncate max-w-[220px]">
                            <MapPin size={12} className="text-[#F05A42]" aria-hidden="true" />
                            {item.venue}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 lg:max-w-xl">
                      <input
                        type="url"
                        value={draft}
                        onChange={(e) =>
                          setRegDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        placeholder="https://forms.gle/..."
                        aria-label={`Registration URL for ${item.title}`}
                        className="admin-input flex-1 px-3.5 py-2 text-xs sm:text-sm"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveRegUrl(item)}
                          disabled={savingRegId === item.id || !isDirty}
                          className="px-3.5 py-2 text-xs admin-btn-primary disabled:opacity-45"
                        >
                          {savingRegId === item.id ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <Save size={13} aria-hidden="true" />
                          )}
                          <span>Save</span>
                        </button>
                        {saved && (
                          <a
                            href={saved}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-2 text-xs admin-btn-secondary inline-flex items-center gap-1"
                          >
                            <span>Open Form</span>
                            <ExternalLink size={12} aria-hidden="true" />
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
      ) : (
      /* Activities Table & Cards */
      <div className="admin-card overflow-hidden">
        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-[var(--admin-text-secondary)]">
            <Loader2 size={18} className="animate-spin text-[#F05A42]" />
            <span>Loading activities...</span>
          </div>
        ) : filteredActivities.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-3">
            <p className="text-sm text-[var(--admin-text-secondary)]">
              No activities found in this view.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={openCreateForm}
                className="px-4 py-2 text-sm admin-btn-primary"
              >
                <Plus size={15} aria-hidden="true" />
                <span>Add Activity</span>
              </button>
              {missingLegacyCount > 0 && (
                <button
                  type="button"
                  onClick={handleMigrateLegacy}
                  disabled={migrating}
                  className="px-4 py-2 text-sm admin-btn-secondary disabled:opacity-60"
                >
                  <Download size={15} className="text-[#F05A42]" aria-hidden="true" />
                  <span>Import Website Activities</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] bg-[var(--admin-surface-subtle)] text-[11px] uppercase tracking-wider text-[var(--admin-text-muted)]">
                    <th className="py-3 px-4 font-semibold">Year</th>
                    <th className="py-3 px-4 font-semibold">Activity</th>
                    <th className="py-3 px-4 font-semibold">Date Label</th>
                    <th className="py-3 px-4 font-semibold">Category / Icon</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-divider)] text-sm">
                  {filteredActivities.map((item) => {
                    const IconComp = ICON_COMPONENTS[item.icon] || Award
                    const images = Array.isArray(item.image_urls) ? item.image_urls : []
                    const thumb = images[0] || ''

                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-[var(--admin-surface-hover)]/55 transition-colors duration-150"
                      >
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold tabular-nums admin-badge-accent">
                            {item.year}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3 min-w-0">
                            {thumb ? (
                              <div className="relative w-11 h-11 rounded-md overflow-hidden border border-[var(--admin-border)] flex-shrink-0 bg-[var(--admin-surface-subtle)]">
                                <img
                                  src={thumb}
                                  alt={item.title}
                                  className="w-full h-full object-cover"
                                />
                                {images.length > 1 && (
                                  <span className="absolute bottom-0 right-0 px-1 text-[10px] font-semibold bg-black/75 text-white rounded-tl">
                                    +{images.length - 1}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className="w-11 h-11 rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface-subtle)] flex items-center justify-center flex-shrink-0">
                                <ImageIcon
                                  size={15}
                                  className="text-[var(--admin-text-muted)]"
                                  aria-hidden="true"
                                />
                              </div>
                            )}

                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-semibold text-[var(--admin-text)] truncate max-w-[240px]">
                                  {item.title}
                                </p>
                                {isUpcomingActivity(item) && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#F05A42]/15 text-[#F05A42] border border-[#F05A42]/30">
                                    Upcoming
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 text-xs text-[var(--admin-text-muted)] mt-0.5 flex-wrap">
                                {item.venue && <span className="truncate max-w-[180px]">{item.venue}</span>}
                                {item.registration_url && (
                                  <a
                                    href={item.registration_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                                  >
                                    <span>Reg Open</span>
                                    <ExternalLink size={11} aria-hidden="true" />
                                  </a>
                                )}
                                {item.external_url && (
                                  <a
                                    href={item.external_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[#F05A42] hover:underline"
                                  >
                                    <span>Link</span>
                                    <ExternalLink size={11} aria-hidden="true" />
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-xs text-[var(--admin-text-secondary)] whitespace-nowrap">
                          {item.date_label || item.activity_date || '—'}
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--admin-text-secondary)]">
                            <IconComp size={14} className="text-[#F05A42] flex-shrink-0" aria-hidden="true" />
                            <span>{item.category || item.icon || 'award'}</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => handleTogglePublished(item)}
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold transition-colors duration-150 ${
                              item.is_published ? 'admin-badge-success' : 'admin-badge-neutral'
                            }`}
                          >
                            {item.is_published ? 'Published' : 'Draft'}
                          </button>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEditForm(item)}
                              className="p-2 rounded-lg text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-hover)] transition-colors duration-150"
                              aria-label={`Edit ${item.title}`}
                            >
                              <Pencil size={15} />
                            </button>

                            {confirmDeleteId === item.id ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleDelete(item.id)}
                                  className="px-2.5 py-1 rounded text-xs font-semibold bg-red-600 text-white hover:bg-red-700"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 rounded text-xs text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)]"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                className="p-2 rounded-lg text-[var(--admin-text-secondary)] hover:text-red-500 hover:bg-red-500/10 transition-colors duration-150"
                                aria-label={`Delete ${item.title}`}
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
            <div className="md:hidden divide-y divide-[var(--admin-divider)]">
              {filteredActivities.map((item) => {
                const IconComp = ICON_COMPONENTS[item.icon] || Award
                const images = Array.isArray(item.image_urls) ? item.image_urls : []
                const thumb = images[0] || ''

                return (
                  <div key={item.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={item.title}
                            className="w-12 h-12 rounded-md object-cover border border-[var(--admin-border)] flex-shrink-0 bg-[var(--admin-surface-subtle)]"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface-subtle)] flex items-center justify-center flex-shrink-0">
                            <IconComp size={16} className="text-[#F05A42]" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-semibold tabular-nums text-[#F05A42]">
                              {item.year}
                            </span>
                            <span className="text-[11px] text-[var(--admin-text-muted)]">
                              · {item.date_label || item.activity_date || 'Date TBA'}
                            </span>
                          </div>
                          <h3 className="text-sm font-semibold text-[var(--admin-text)] mt-0.5">
                            {item.title}
                          </h3>
                          {item.venue && (
                            <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">{item.venue}</p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleTogglePublished(item)}
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold flex-shrink-0 ${
                          item.is_published ? 'admin-badge-success' : 'admin-badge-neutral'
                        }`}
                      >
                        {item.is_published ? 'Published' : 'Draft'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs text-[var(--admin-text-muted)]">
                        {images.length} photo{images.length === 1 ? '' : 's'}
                        {item.category ? ` · ${item.category}` : ''}
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          className="px-3 py-1.5 text-xs admin-btn-secondary"
                        >
                          <Pencil size={13} />
                          <span>Edit</span>
                        </button>
                        {confirmDeleteId === item.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDelete(item.id)}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1.5 text-xs text-[var(--admin-text-secondary)]"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium admin-alert-error"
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
      )}

      {/* Add / Edit Activity Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px] overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="activity-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving && !uploadingImage) {
              closeForm()
            }
          }}
        >
          <div className="w-full max-w-2xl admin-modal-panel overflow-hidden my-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--admin-border)]">
              <h2 id="activity-modal-title">
                {editingId ? 'Edit Activity' : 'Add Activity'}
              </h2>
              <button
                type="button"
                onClick={() => closeForm()}
                disabled={saving || uploadingImage}
                className="p-1.5 rounded-lg text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-hover)] disabled:opacity-50"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={(e) => handleSubmit(e)} className="p-5 space-y-4 max-h-[82dvh] overflow-y-auto">
              {modalError && (
                <div role="alert" className="p-3 flex items-start gap-2 text-xs admin-alert-error">
                  <AlertCircle size={15} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="act-title" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                    Activity Title (Timeline Card) *
                  </label>
                  <input
                    id="act-title"
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g., UiVerse"
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="act-detail-title" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                    Modal Heading Title (optional, defaults to Activity Title)
                  </label>
                  <input
                    id="act-detail-title"
                    type="text"
                    value={formData.detail_title}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, detail_title: e.target.value }))
                    }
                    placeholder="e.g., UiVerse – Hands-on Workshop on AI and UiPath Studio"
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="act-year" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                    Year *
                  </label>
                  <input
                    id="act-year"
                    type="number"
                    min={2000}
                    max={2100}
                    required
                    value={formData.year}
                    onChange={(e) => setFormData((prev) => ({ ...prev, year: e.target.value }))}
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="act-order" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                    Display Order (within year)
                  </label>
                  <input
                    id="act-order"
                    type="number"
                    min={0}
                    value={formData.display_order}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, display_order: e.target.value }))
                    }
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="act-date" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                    Activity Date
                  </label>
                  <input
                    id="act-date"
                    type="date"
                    value={formData.activity_date}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, activity_date: e.target.value }))
                    }
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="act-date-label" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                    Display Date Label (shown in modal badge)
                  </label>
                  <input
                    id="act-date-label"
                    type="text"
                    value={formData.date_label}
                    onChange={(e) => setFormData((prev) => ({ ...prev, date_label: e.target.value }))}
                    placeholder="e.g., 21/12/2021 to 31/12/2021"
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="act-icon" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                    Timeline Icon
                  </label>
                  <select
                    id="act-icon"
                    value={formData.icon}
                    onChange={(e) => setFormData((prev) => ({ ...prev, icon: e.target.value }))}
                    className="admin-input px-3.5 py-2.5 text-sm"
                  >
                    {ACTIVITY_ICON_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="act-category" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                    Category
                  </label>
                  <input
                    id="act-category"
                    list="activity-category-options"
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value }))}
                    placeholder="e.g., Workshop, Hackathon, Webinar"
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                  <datalist id="activity-category-options">
                    {ACTIVITY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label htmlFor="act-venue" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                    Venue / Location (optional)
                  </label>
                  <input
                    id="act-venue"
                    type="text"
                    value={formData.venue}
                    onChange={(e) => setFormData((prev) => ({ ...prev, venue: e.target.value }))}
                    placeholder="e.g., SSR Hall, Sri Sairam Engineering College"
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="act-ext-url" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                    External Link URL (optional)
                  </label>
                  <input
                    id="act-ext-url"
                    type="url"
                    value={formData.external_url}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, external_url: e.target.value }))
                    }
                    placeholder="https://..."
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="act-reg-url" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                    Registration Form URL (optional)
                  </label>
                  <input
                    id="act-reg-url"
                    type="url"
                    value={formData.registration_url}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, registration_url: e.target.value }))
                    }
                    placeholder="https://forms.gle/..."
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="act-program-status" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                    Program Stage
                  </label>
                  <select
                    id="act-program-status"
                    value={formData.program_status}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, program_status: e.target.value }))
                    }
                    className="admin-input px-3.5 py-2.5 text-sm"
                  >
                    <option value="auto">Auto (based on Activity Date)</option>
                    <option value="upcoming">Upcoming Program</option>
                    <option value="completed">Completed / Archive</option>
                  </select>
                </div>

                {/* Multi-Image Carousel Manager */}
                <div className="sm:col-span-2 space-y-2.5">
                  <span className="block text-xs font-medium text-[var(--admin-text-secondary)]">
                    Activity Photos / Posters ({formData.image_urls.length})
                  </span>

                  {formData.image_urls.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {formData.image_urls.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="admin-well p-1.5 space-y-1.5 flex flex-col"
                        >
                          <div className="aspect-[16/10] w-full rounded overflow-hidden bg-black/20 flex items-center justify-center">
                            <img
                              src={url}
                              alt={`Activity preview ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="flex items-center justify-between gap-1 text-[11px]">
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => handleMoveImage(idx, -1)}
                                disabled={idx === 0}
                                className="p-1 rounded text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] disabled:opacity-25"
                                aria-label="Move image left"
                              >
                                <ArrowLeft size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveImage(idx, 1)}
                                disabled={idx === formData.image_urls.length - 1}
                                className="p-1 rounded text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] disabled:opacity-25"
                                aria-label="Move image right"
                              >
                                <ArrowRight size={12} />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(idx)}
                              className="px-1.5 py-0.5 rounded text-red-500 hover:bg-red-500/10 font-medium"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <label
                      htmlFor="act-image-files"
                      className={`px-3 py-2 text-xs admin-btn-secondary cursor-pointer ${
                        uploadingImage ? 'opacity-60 pointer-events-none' : ''
                      }`}
                    >
                      {uploadingImage ? (
                        <Loader2 size={14} className="animate-spin text-[#F05A42]" />
                      ) : (
                        <Upload size={14} className="text-[#F05A42]" aria-hidden="true" />
                      )}
                      <span>{uploadingImage ? 'Uploading...' : 'Upload Photo(s)'}</span>
                      <input
                        id="act-image-files"
                        type="file"
                        multiple
                        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                        onChange={handleImageFilesChange}
                        className="sr-only"
                      />
                    </label>

                    <div className="flex-1 min-w-[200px] flex items-center gap-1.5">
                      <input
                        type="text"
                        value={manualImageInput}
                        onChange={(e) => setManualImageInput(e.target.value)}
                        placeholder="Or paste /assets/events/... or Storage URL"
                        aria-label="Add image URL"
                        className="admin-input flex-1 px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleAddImageUrl}
                        className="px-3 py-2 text-xs admin-btn-secondary"
                      >
                        Add URL
                      </button>
                    </div>
                  </div>

                  {uploadingImage && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-[var(--admin-text-secondary)]">
                        <span>Uploading to Supabase Storage...</span>
                        <span className="tabular-nums">{uploadProgress}%</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[var(--admin-border-strong)] overflow-hidden">
                        <div
                          className="h-full bg-[#F05A42] transition-all duration-200"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {uploadNotice && !uploadingImage && (
                    <p className="text-[11px] text-[var(--admin-success-text)]">{uploadNotice}</p>
                  )}

                  <p className="text-[11px] text-[var(--admin-text-muted)]">
                    Accepted: JPG, JPEG, PNG, WebP (max 5 MB each). Multiple images appear as a
                    carousel in the Details popup.
                  </p>
                </div>

                {/* Full Description */}
                <div className="sm:col-span-2">
                  <label htmlFor="act-desc" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                    Details Description
                  </label>
                  <textarea
                    id="act-desc"
                    rows={5}
                    value={formData.description}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, description: e.target.value }))
                    }
                    placeholder="Full activity summary and highlights shown in the Details popup..."
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="sm:col-span-2 flex items-center gap-2.5 pt-1">
                  <input
                    id="act-published"
                    type="checkbox"
                    checked={formData.is_published}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, is_published: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#F05A42] rounded cursor-pointer"
                  />
                  <label
                    htmlFor="act-published"
                    className="text-sm text-[var(--admin-text)] cursor-pointer"
                  >
                    Published (visible on the public Activities timeline)
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => closeForm()}
                  disabled={saving || uploadingImage}
                  className="px-4 py-2 text-sm admin-btn-secondary disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving || uploadingImage}
                  onClick={() => handleSubmit(null, false)}
                  className="px-4 py-2 text-sm admin-btn-secondary disabled:opacity-60"
                >
                  Save as Draft
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingImage}
                  className="px-4 py-2 text-sm admin-btn-primary disabled:opacity-60"
                >
                  {saving && <Loader2 size={15} className="animate-spin" />}
                  <span>{editingId ? 'Save Changes' : 'Save Activity'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
