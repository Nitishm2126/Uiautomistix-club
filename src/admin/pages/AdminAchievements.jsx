import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  Award,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
  Upload,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon,
  Calendar,
  ExternalLink,
} from 'lucide-react'
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_IMAGES_BUCKET,
  buildAchievementStorageFolder,
  createAchievement,
  deleteAchievement,
  getAllAchievements,
  isAchievementsSchemaMissing,
  reorderAchievements,
  updateAchievement,
  uploadAchievementImage,
  validateOptionalSocialUrl,
} from '../../services/achievementsService'
import {
  isSupabaseStorageUrl,
  removeStorageImageByUrl,
} from '../../services/storageService'

function getEmptyForm(nextOrder = 1) {
  return {
    title: '',
    description: '',
    achievement_date: '',
    achievement_year: new Date().getFullYear(),
    category: '',
    image_urls: [],
    instagram_url: '',
    linkedin_url: '',
    display_order: nextOrder,
    is_published: true,
  }
}

function formatDisplayDate(dateStr) {
  if (!dateStr) return '—'
  const parsed = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return String(dateStr)
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export default function AdminAchievements() {
  const location = useLocation()
  const [achievements, setAchievements] = useState([])
  const [schemaMissing, setSchemaMissing] = useState(false)
  const [filterMode, setFilterMode] = useState('all') // 'all' | 'published' | 'draft' | year string
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Modal & Form state
  const [formOpen, setFormOpen] = useState(() => Boolean(location.state?.openCreate))
  const [editingId, setEditingId] = useState(null)
  const [editingSource, setEditingSource] = useState(null)
  const [formData, setFormData] = useState(() => getEmptyForm(1))
  const [modalError, setModalError] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [reorderingId, setReorderingId] = useState(null)

  // Image upload state
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadNotice, setUploadNotice] = useState('')
  const stagedUploadsRef = useRef([])

  const applyResponse = useCallback((res) => {
    const missing = isAchievementsSchemaMissing(res.error)
    setSchemaMissing(missing)
    if (res.error && !missing) {
      setError(res.error.message || 'Failed to load achievements.')
    } else {
      setError('')
    }
    setAchievements(res.data || [])
    setLoading(false)
  }, [])

  const loadAchievements = useCallback(async () => {
    setLoading(true)
    const res = await getAllAchievements()
    applyResponse(res)
  }, [applyResponse])

  useEffect(() => {
    let active = true

    async function init() {
      const res = await getAllAchievements()
      if (!active) return
      applyResponse(res)
    }

    init()
    return () => {
      active = false
    }
  }, [applyResponse])

  const cleanupStagedUploads = useCallback((keepUrls = []) => {
    const keepSet = new Set(keepUrls)
    const toRemove = stagedUploadsRef.current.filter((u) => u && !keepSet.has(u))
    stagedUploadsRef.current = []
    toRemove.forEach((url) => {
      removeStorageImageByUrl(url, ACHIEVEMENT_IMAGES_BUCKET).catch(() => {})
    })
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupStagedUploads([])
    }
  }, [cleanupStagedUploads])

  const closeForm = useCallback(
    ({ keepUrls = [] } = {}) => {
      cleanupStagedUploads(keepUrls)
      setFormOpen(false)
      setEditingId(null)
      setEditingSource(null)
      setModalError('')
      setUploadNotice('')
      setUploadProgress(0)
    },
    [cleanupStagedUploads]
  )

  // Close modal with Escape key
  useEffect(() => {
    if (!formOpen) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !saving && !uploadingImage) {
        closeForm()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [formOpen, saving, uploadingImage, closeForm])

  const openCreateForm = () => {
    stagedUploadsRef.current = []
    const nextOrder =
      achievements.reduce((max, item) => Math.max(max, Number(item.display_order) || 0), 0) + 1
    setEditingId(null)
    setEditingSource(null)
    setFormData(getEmptyForm(nextOrder))
    setModalError('')
    setUploadNotice('')
    setUploadProgress(0)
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
      description: item.description || '',
      achievement_date: item.achievement_date || '',
      achievement_year: item.achievement_year || new Date().getFullYear(),
      category: item.category || '',
      image_urls: Array.isArray(item.image_urls) ? [...item.image_urls] : [],
      instagram_url: item.instagram_url || '',
      linkedin_url: item.linkedin_url || '',
      display_order: Number.isFinite(Number(item.display_order))
        ? Number(item.display_order)
        : 1,
      is_published: Boolean(item.is_published),
    })
    setModalError('')
    setUploadNotice('')
    setUploadProgress(0)
    setError('')
    setSuccess('')
    setFormOpen(true)
  }

  const handleImageFilesChange = async (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (files.length === 0) return

    setModalError('')
    setUploadNotice('')
    setUploadingImage(true)
    setUploadProgress(5)

    const folder = buildAchievementStorageFolder(editingId, formData.title)
    const uploadedUrls = []

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i]
      const { url, error: uploadError } = await uploadAchievementImage(file, {
        folder,
        onProgress: (pct) => {
          const overall = Math.round(((i + pct / 100) / files.length) * 100)
          setUploadProgress(overall)
        },
      })

      if (uploadError) {
        setUploadingImage(false)
        setUploadProgress(0)
        // Clean up any partial files from this failed batch
        if (uploadedUrls.length > 0) {
          uploadedUrls.forEach((u) => removeStorageImageByUrl(u, ACHIEVEMENT_IMAGES_BUCKET))
        }
        setModalError(
          uploadError.message ||
            'Upload failed. Ensure the "achievement-images" bucket and admin policies exist.'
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
        `Uploaded ${uploadedUrls.length} image${uploadedUrls.length === 1 ? '' : 's'} to Storage. Save to apply changes.`
      )
    }
  }

  const handleMoveImage = (idx, delta) => {
    setFormData((prev) => {
      const targetIdx = idx + delta
      if (targetIdx < 0 || targetIdx >= prev.image_urls.length) return prev
      const next = [...prev.image_urls]
      const [moved] = next.splice(idx, 1)
      next.splice(targetIdx, 0, moved)
      return { ...prev, image_urls: next }
    })
  }

  const handleRemoveImage = (idx) => {
    setFormData((prev) => {
      const targetUrl = prev.image_urls[idx]
      // If removing a newly staged image (not yet saved to DB), remove from Storage immediately
      if (targetUrl && stagedUploadsRef.current.includes(targetUrl)) {
        stagedUploadsRef.current = stagedUploadsRef.current.filter((u) => u !== targetUrl)
        removeStorageImageByUrl(targetUrl, ACHIEVEMENT_IMAGES_BUCKET).catch(() => {})
      }
      return {
        ...prev,
        image_urls: prev.image_urls.filter((_, i) => i !== idx),
      }
    })
  }

  const handleSubmit = async (e, overridePublish) => {
    e?.preventDefault()
    setModalError('')
    setError('')
    setSuccess('')

    const title = formData.title.trim()
    const description = formData.description.trim()
    if (!title) {
      setModalError('Achievement Title is required.')
      return
    }
    if (!description) {
      setModalError('Short Description is required.')
      return
    }
    if (uploadingImage) {
      setModalError('Please wait for image uploads to finish.')
      return
    }

    const parsedYear = formData.achievement_year
      ? Number.parseInt(String(formData.achievement_year), 10)
      : null
    if (parsedYear !== null && (!Number.isFinite(parsedYear) || parsedYear < 2000 || parsedYear > 2100)) {
      setModalError('Achievement Year must be between 2000 and 2100.')
      return
    }

    const igCheck = validateOptionalSocialUrl(formData.instagram_url, 'Instagram Post URL')
    if (!igCheck.valid) {
      setModalError(igCheck.error)
      return
    }

    const liCheck = validateOptionalSocialUrl(formData.linkedin_url, 'LinkedIn Post URL')
    if (!liCheck.valid) {
      setModalError(liCheck.error)
      return
    }

    const parsedOrder = Number.parseInt(String(formData.display_order), 10)
    const displayOrder = Number.isFinite(parsedOrder) && parsedOrder >= 0 ? parsedOrder : 0
    const isPublished =
      typeof overridePublish === 'boolean' ? overridePublish : Boolean(formData.is_published)

    const cleanImages = formData.image_urls.map((u) => u.trim()).filter(Boolean)

    const payload = {
      title,
      description,
      achievement_date: formData.achievement_date || null,
      achievement_year: parsedYear,
      category: formData.category.trim() || null,
      image_urls: cleanImages,
      instagram_url: igCheck.url,
      linkedin_url: liCheck.url,
      display_order: displayOrder,
      is_published: isPublished,
    }

    setSaving(true)

    if (editingId) {
      const { error: updateErr } = await updateAchievement(editingId, payload)
      if (updateErr) {
        setModalError(updateErr.message || 'Failed to update achievement.')
        setSaving(false)
        return
      }

      // DB updated cleanly — now remove any old Storage URLs no longer referenced
      const nextSet = new Set(cleanImages)
      const droppedUrls = (editingSource?.image_urls || []).filter(
        (u) => u && !nextSet.has(u) && isSupabaseStorageUrl(u, ACHIEVEMENT_IMAGES_BUCKET)
      )
      for (const oldUrl of droppedUrls) {
        await removeStorageImageByUrl(oldUrl, ACHIEVEMENT_IMAGES_BUCKET)
      }

      setSuccess(
        isPublished
          ? `Achievement "${title}" updated and published.`
          : `Achievement "${title}" updated as draft.`
      )
    } else {
      const { error: createErr } = await createAchievement(payload)
      if (createErr) {
        setModalError(createErr.message || 'Failed to create achievement.')
        setSaving(false)
        return
      }

      setSuccess(
        isPublished
          ? `Achievement "${title}" created and published.`
          : `Achievement "${title}" saved as draft.`
      )
    }

    setSaving(false)
    closeForm({ keepUrls: cleanImages })
    await loadAchievements()
  }

  const handleTogglePublished = async (item) => {
    setError('')
    setSuccess('')
    const nextPublished = !item.is_published
    const { error: updErr } = await updateAchievement(item.id, { is_published: nextPublished })
    if (updErr) {
      setError(updErr.message || 'Failed to update publication status.')
      return
    }
    setAchievements((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, is_published: nextPublished } : row))
    )
    setSuccess(
      nextPublished
        ? `"${item.title}" is now published at /achievements.`
        : `"${item.title}" moved to draft.`
    )
  }

  const handleMoveOrder = async (idx, delta) => {
    const targetIdx = idx + delta
    if (targetIdx < 0 || targetIdx >= filteredAchievements.length) return

    const current = filteredAchievements[idx]
    const neighbor = filteredAchievements[targetIdx]

    const curOrder = Number.isFinite(Number(current.display_order)) ? Number(current.display_order) : idx + 1
    const nbrOrder = Number.isFinite(Number(neighbor.display_order))
      ? Number(neighbor.display_order)
      : targetIdx + 1

    const nextCurOrder = curOrder === nbrOrder ? targetIdx + 1 : nbrOrder
    const nextNbrOrder = curOrder === nbrOrder ? idx + 1 : curOrder

    setReorderingId(current.id)
    setError('')

    const { error: reorderErr } = await reorderAchievements([
      { id: current.id, display_order: nextCurOrder },
      { id: neighbor.id, display_order: nextNbrOrder },
    ])

    setReorderingId(null)
    if (reorderErr) {
      setError(reorderErr.message || 'Failed to reorder achievements.')
      return
    }
    await loadAchievements()
  }

  const handleConfirmDelete = async (id) => {
    setError('')
    setSuccess('')
    const target = achievements.find((row) => row.id === id)
    const { error: delErr } = await deleteAchievement(id)
    if (delErr) {
      setError(delErr.message || 'Failed to delete achievement.')
      return
    }

    // DB delete succeeded — now remove Storage files
    for (const url of target?.image_urls || []) {
      if (isSupabaseStorageUrl(url, ACHIEVEMENT_IMAGES_BUCKET)) {
        await removeStorageImageByUrl(url, ACHIEVEMENT_IMAGES_BUCKET)
      }
    }

    setConfirmDeleteId(null)
    setSuccess(`Achievement "${target?.title || ''}" deleted.`)
    await loadAchievements()
  }

  const availableYears = [
    ...new Set(achievements.map((a) => Number(a.achievement_year)).filter(Boolean)),
  ].sort((a, b) => b - a)

  const publishedCount = achievements.filter((a) => a.is_published).length
  const draftCount = achievements.length - publishedCount

  const filteredAchievements = achievements.filter((item) => {
    if (filterMode === 'published') return Boolean(item.is_published)
    if (filterMode === 'draft') return !item.is_published
    if (filterMode !== 'all') return Number(item.achievement_year) === Number(filterMode)
    return true
  })

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1>Achievements</h1>
          <p className="text-sm text-[var(--admin-text-secondary)] mt-1">
            Manage competition wins, honors, multi-photo galleries, and social post links shown in the{' '}
            <a
              href="/#achievements"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#F05A42] hover:underline font-medium"
            >
              Achievements timeline
            </a>
            .
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          disabled={schemaMissing}
          className="px-4 py-2.5 text-sm admin-btn-primary self-start sm:self-auto disabled:opacity-50"
        >
          <Plus size={16} aria-hidden="true" />
          <span>Add Achievement</span>
        </button>
      </div>

      {/* Schema Setup Notice */}
      {schemaMissing && (
        <div role="alert" className="p-4 flex items-start gap-3 text-sm admin-alert-error">
          <AlertCircle size={18} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">Database setup required for Achievements</p>
            <p className="text-xs opacity-90">
              Run <code className="px-1.5 py-0.5 rounded bg-black/20">supabase/achievements_setup.sql</code>{' '}
              in your Supabase SQL Editor to create the{' '}
              <code className="px-1.5 py-0.5 rounded bg-black/20">public.achievements</code> table,
              RLS policies, and the{' '}
              <code className="px-1.5 py-0.5 rounded bg-black/20">achievement-images</code> Storage
              bucket.
            </p>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      {!schemaMissing && (
        <div
          role="tablist"
          aria-label="Filter achievements"
          className="admin-card inline-flex flex-wrap items-center gap-1 p-1 rounded-xl"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filterMode === 'all'}
            onClick={() => setFilterMode('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filterMode === 'all'
                ? 'bg-[#F05A42] text-white'
                : 'text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)]'
            }`}
          >
            All ({achievements.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filterMode === 'published'}
            onClick={() => setFilterMode('published')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filterMode === 'published'
                ? 'bg-[#F05A42] text-white'
                : 'text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)]'
            }`}
          >
            Published ({publishedCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filterMode === 'draft'}
            onClick={() => setFilterMode('draft')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filterMode === 'draft'
                ? 'bg-[#F05A42] text-white'
                : 'text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)]'
            }`}
          >
            Drafts ({draftCount})
          </button>

          {availableYears.map((yr) => {
            const active = String(filterMode) === String(yr)
            return (
              <button
                key={yr}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilterMode(String(yr))}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium tabular-nums transition-colors ${
                  active
                    ? 'bg-[#F05A42] text-white'
                    : 'text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)]'
                }`}
              >
                {yr}
              </button>
            )
          })}
        </div>
      )}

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

      {/* Achievements Table / Cards */}
      <div className="admin-card overflow-hidden">
        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-[var(--admin-text-secondary)]">
            <Loader2 size={18} className="animate-spin text-[#F05A42]" />
            <span>Loading achievements...</span>
          </div>
        ) : filteredAchievements.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-3">
            <Award size={28} className="mx-auto text-[var(--admin-text-muted)]" />
            <p className="text-sm font-medium text-[var(--admin-text)]">
              {achievements.length === 0
                ? 'No achievements created yet'
                : 'No achievements match this filter'}
            </p>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {achievements.length === 0
                ? 'Click "Add Achievement" to publish competition wins, recognitions, and club milestones.'
                : 'Switch filter tabs or clear selection to view all items.'}
            </p>
            {achievements.length === 0 && !schemaMissing && (
              <button
                type="button"
                onClick={openCreateForm}
                className="px-4 py-2 text-sm admin-btn-primary inline-flex"
              >
                <Plus size={15} aria-hidden="true" />
                <span>Add Achievement</span>
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] bg-[var(--admin-surface-subtle)] text-[11px] uppercase tracking-wider text-[var(--admin-text-muted)]">
                    <th className="py-3 px-4 font-semibold">Order</th>
                    <th className="py-3 px-4 font-semibold">Achievement</th>
                    <th className="py-3 px-4 font-semibold">Date / Year</th>
                    <th className="py-3 px-4 font-semibold">Social Links</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-divider)] text-sm">
                  {filteredAchievements.map((item, idx) => {
                    const images = Array.isArray(item.image_urls) ? item.image_urls : []
                    const thumb = images[0] || ''

                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-[var(--admin-surface-hover)]/50 transition-colors"
                      >
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <span className="w-6 text-xs font-semibold tabular-nums text-[var(--admin-text-secondary)]">
                              {item.display_order}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleMoveOrder(idx, -1)}
                              disabled={idx === 0 || reorderingId === item.id}
                              aria-label="Move up"
                              className="p-1 rounded text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] disabled:opacity-30"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveOrder(idx, 1)}
                              disabled={
                                idx === filteredAchievements.length - 1 ||
                                reorderingId === item.id
                              }
                              aria-label="Move down"
                              className="p-1 rounded text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] disabled:opacity-30"
                            >
                              <ArrowDown size={13} />
                            </button>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3 min-w-0">
                            {thumb ? (
                              <div className="relative w-12 h-12 rounded-md overflow-hidden border border-[var(--admin-border)] bg-[#090909] flex-shrink-0">
                                <img
                                  src={thumb}
                                  alt={item.title}
                                  className="w-full h-full object-contain"
                                />
                                {images.length > 1 && (
                                  <span className="absolute bottom-0 right-0 px-1 text-[10px] font-semibold bg-black/80 text-white rounded-tl">
                                    +{images.length - 1}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className="w-12 h-12 rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface-subtle)] flex items-center justify-center flex-shrink-0">
                                <ImageIcon
                                  size={16}
                                  className="text-[var(--admin-text-muted)]"
                                  aria-hidden="true"
                                />
                              </div>
                            )}

                            <div className="min-w-0">
                              <p className="font-semibold text-[var(--admin-text)] truncate max-w-[260px]">
                                {item.title}
                              </p>
                              <p className="text-xs text-[var(--admin-text-muted)] truncate max-w-[260px] mt-0.5">
                                {item.category ? `${item.category} · ` : ''}
                                {item.description}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-xs text-[var(--admin-text-secondary)] whitespace-nowrap">
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold tabular-nums admin-badge-accent">
                              {item.achievement_year || '—'}
                            </span>
                            {item.achievement_date && (
                              <p className="text-[11px] text-[var(--admin-text-muted)]">
                                {formatDisplayDate(item.achievement_date)}
                              </p>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                          <div className="flex items-center gap-2">
                            {item.instagram_url && (
                              <a
                                href={item.instagram_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded admin-badge-accent hover:underline"
                              >
                                <span>Instagram</span>
                                <ExternalLink size={10} />
                              </a>
                            )}
                            {item.linkedin_url && (
                              <a
                                href={item.linkedin_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded admin-badge-neutral hover:underline"
                              >
                                <span>LinkedIn</span>
                                <ExternalLink size={10} />
                              </a>
                            )}
                            {!item.instagram_url && !item.linkedin_url && (
                              <span className="text-[var(--admin-text-muted)]">—</span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => handleTogglePublished(item)}
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold transition-colors ${
                              item.is_published ? 'admin-badge-success' : 'admin-badge-neutral'
                            }`}
                          >
                            {item.is_published ? 'Published' : 'Draft'}
                          </button>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {confirmDeleteId === item.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleConfirmDelete(item.id)}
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
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditForm(item)}
                                aria-label={`Edit ${item.title}`}
                                className="p-2 rounded-lg text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-hover)]"
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                aria-label={`Delete ${item.title}`}
                                className="p-2 rounded-lg text-[var(--admin-text-secondary)] hover:text-red-500 hover:bg-red-500/10"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-[var(--admin-divider)]">
              {filteredAchievements.map((item, idx) => {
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
                            className="w-12 h-12 rounded-md object-contain bg-[#090909] border border-[var(--admin-border)] flex-shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface-subtle)] flex items-center justify-center flex-shrink-0">
                            <Award size={16} className="text-[#F05A42]" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span className="font-semibold text-[#F05A42] tabular-nums">
                              #{item.display_order} · {item.achievement_year || '—'}
                            </span>
                            {item.achievement_date && (
                              <span className="inline-flex items-center gap-1 text-[var(--admin-text-muted)]">
                                <Calendar size={10} />
                                {formatDisplayDate(item.achievement_date)}
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm font-semibold text-[var(--admin-text)] mt-0.5">
                            {item.title}
                          </h3>
                          {item.category && (
                            <p className="text-[11px] text-[var(--admin-text-muted)]">
                              {item.category}
                            </p>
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
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveOrder(idx, -1)}
                          disabled={idx === 0 || reorderingId === item.id}
                          className="p-1.5 rounded border border-[var(--admin-border)] text-[var(--admin-text-secondary)] disabled:opacity-30"
                          aria-label="Move up"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveOrder(idx, 1)}
                          disabled={
                            idx === filteredAchievements.length - 1 || reorderingId === item.id
                          }
                          className="p-1.5 rounded border border-[var(--admin-border)] text-[var(--admin-text-secondary)] disabled:opacity-30"
                          aria-label="Move down"
                        >
                          <ArrowDown size={13} />
                        </button>
                        <span className="text-[11px] text-[var(--admin-text-muted)] ml-1">
                          {images.length} photo{images.length === 1 ? '' : 's'}
                        </span>
                      </div>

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
                              onClick={() => handleConfirmDelete(item.id)}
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

      {/* Add / Edit Achievement Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px] overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="achievement-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving && !uploadingImage) {
              closeForm()
            }
          }}
        >
          <div className="w-full max-w-2xl admin-modal-panel overflow-hidden my-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--admin-border)]">
              <h2 id="achievement-modal-title">
                {editingId ? 'Edit Achievement' : 'Add Achievement'}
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

            <form
              onSubmit={(e) => handleSubmit(e)}
              className="p-5 space-y-4 max-h-[82dvh] overflow-y-auto"
            >
              {modalError && (
                <div role="alert" className="p-3 flex items-start gap-2 text-xs admin-alert-error">
                  <AlertCircle size={15} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="ach-title"
                    className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5"
                  >
                    Achievement Title <span className="text-[#F05A42]">*</span>
                  </label>
                  <input
                    id="ach-title"
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g., UiPath Student Developer Champion 2026"
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ach-date"
                    className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5"
                  >
                    Achievement Date
                  </label>
                  <input
                    id="ach-date"
                    type="date"
                    value={formData.achievement_date}
                    onChange={(e) => {
                      const nextDate = e.target.value
                      const derivedYear = nextDate ? Number(nextDate.slice(0, 4)) : null
                      setFormData((prev) => ({
                        ...prev,
                        achievement_date: nextDate,
                        achievement_year:
                          derivedYear && Number.isFinite(derivedYear)
                            ? derivedYear
                            : prev.achievement_year,
                      }))
                    }}
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ach-year"
                    className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5"
                  >
                    Achievement Year
                  </label>
                  <input
                    id="ach-year"
                    type="number"
                    min={2000}
                    max={2100}
                    value={formData.achievement_year}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, achievement_year: e.target.value }))
                    }
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ach-category"
                    className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5"
                  >
                    Category (optional)
                  </label>
                  <input
                    id="ach-category"
                    type="text"
                    list="achievement-category-options"
                    value={formData.category}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, category: e.target.value }))
                    }
                    placeholder="e.g., Competition Win, Recognition"
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                  <datalist id="achievement-category-options">
                    {ACHIEVEMENT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label
                    htmlFor="ach-order"
                    className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5"
                  >
                    Display Order
                  </label>
                  <input
                    id="ach-order"
                    type="number"
                    min={0}
                    value={formData.display_order}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, display_order: e.target.value }))
                    }
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="ach-desc"
                    className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5"
                  >
                    Short Description <span className="text-[#F05A42]">*</span>
                  </label>
                  <textarea
                    id="ach-desc"
                    rows={4}
                    required
                    value={formData.description}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, description: e.target.value }))
                    }
                    placeholder="Concise summary of the achievement, milestone, or competition win..."
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                {/* Multi-Image Storage Upload & Reorder */}
                <div className="sm:col-span-2 space-y-2.5">
                  <span className="block text-xs font-medium text-[var(--admin-text-secondary)]">
                    Achievement Images ({formData.image_urls.length})
                  </span>

                  {formData.image_urls.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {formData.image_urls.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="admin-well p-1.5 space-y-1.5 flex flex-col"
                        >
                          <div className="aspect-[4/3] w-full rounded overflow-hidden bg-[#090909] flex items-center justify-center">
                            <img
                              src={url}
                              alt={`Preview ${idx + 1}`}
                              className="w-full h-full object-contain"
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

                  <div className="flex flex-wrap items-center gap-3">
                    <label
                      htmlFor="ach-image-files"
                      className={`px-3.5 py-2 text-xs admin-btn-secondary cursor-pointer ${
                        uploadingImage ? 'opacity-60 pointer-events-none' : ''
                      }`}
                    >
                      {uploadingImage ? (
                        <Loader2 size={14} className="animate-spin text-[#F05A42]" />
                      ) : (
                        <Upload size={14} className="text-[#F05A42]" aria-hidden="true" />
                      )}
                      <span>
                        {uploadingImage ? `Uploading (${uploadProgress}%)` : 'Upload Image(s)'}
                      </span>
                      <input
                        id="ach-image-files"
                        type="file"
                        multiple
                        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                        onChange={handleImageFilesChange}
                        className="sr-only"
                      />
                    </label>

                    <span className="text-[11px] text-[var(--admin-text-muted)]">
                      JPG, JPEG, PNG, or WebP (max 5 MB each) · Stored in{' '}
                      <code>achievement-images</code>
                    </span>
                  </div>

                  {uploadingImage && (
                    <div className="h-1.5 w-full rounded-full bg-[var(--admin-border-strong)] overflow-hidden">
                      <div
                        className="h-full bg-[#F05A42] transition-all duration-200"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  )}

                  {uploadNotice && !uploadingImage && (
                    <p className="text-[11px] text-[var(--admin-success-text)]">{uploadNotice}</p>
                  )}
                </div>

                {/* Social Media URLs */}
                <div>
                  <label
                    htmlFor="ach-ig-url"
                    className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5"
                  >
                    Instagram Post URL (optional)
                  </label>
                  <input
                    id="ach-ig-url"
                    type="url"
                    value={formData.instagram_url}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, instagram_url: e.target.value }))
                    }
                    placeholder="https://www.instagram.com/p/..."
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ach-li-url"
                    className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5"
                  >
                    LinkedIn Post URL (optional)
                  </label>
                  <input
                    id="ach-li-url"
                    type="url"
                    value={formData.linkedin_url}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, linkedin_url: e.target.value }))
                    }
                    placeholder="https://www.linkedin.com/posts/..."
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="sm:col-span-2 flex items-center gap-2.5 pt-1">
                  <input
                    id="ach-published"
                    type="checkbox"
                    checked={formData.is_published}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, is_published: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#F05A42] rounded cursor-pointer"
                  />
                  <label
                    htmlFor="ach-published"
                    className="text-sm text-[var(--admin-text)] cursor-pointer"
                  >
                    Published (visible on the public Achievements timeline)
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
                  onClick={() => {}}
                  className="px-4 py-2 text-sm admin-btn-primary disabled:opacity-60"
                >
                  {saving && <Loader2 size={15} className="animate-spin" />}
                  <span>
                    {formData.is_published
                      ? editingId
                        ? 'Save & Publish'
                        : 'Publish Achievement'
                      : editingId
                        ? 'Save Changes'
                        : 'Save Achievement'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
