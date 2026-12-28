import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Trophy,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
  Upload,
  CloudUpload,
  Download,
  Eye,
  EyeOff,
  Star,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon,
} from 'lucide-react'
import {
  getAdminRecognition,
  saveRecognitionSettings,
  createRecognitionEntry,
  updateRecognitionEntry,
  setCurrentRecognitionEntry,
  deleteRecognitionEntry,
  migrateLegacyRecognition,
  migrateRecognitionPosterToStorage,
} from '../../services/recognitionService'
import {
  RECOGNITION_IMAGES_BUCKET,
  uploadRecognitionImage,
  removeStorageImageByUrl,
  isSupabaseStorageUrl,
} from '../../services/storageService'
import {
  DEFAULT_RECOGNITION_SETTINGS,
  LEGACY_RECOGNITION_ENTRIES,
} from '../../data/legacyRecognitionMigration'

function getEmptyEntryForm(nextOrder = 1) {
  return {
    academic_year: '',
    student_name: '',
    display_order: nextOrder,
    is_current: false,
    is_active: true,
  }
}

export default function AdminGlobalRecognition() {
  const [loading, setLoading] = useState(true)
  const [schemaMissing, setSchemaMissing] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Settings state (heading, subtitle, poster, published)
  const [settingsForm, setSettingsForm] = useState({
    eyebrow: DEFAULT_RECOGNITION_SETTINGS.eyebrow,
    heading: DEFAULT_RECOGNITION_SETTINGS.heading,
    description: DEFAULT_RECOGNITION_SETTINGS.description,
    poster_url: '',
    is_published: true,
  })
  const [savedPosterUrl, setSavedPosterUrl] = useState('')
  const [savingSettings, setSavingSettings] = useState(false)
  const [togglingPublish, setTogglingPublish] = useState(false)

  // Poster upload & storage migration state
  const [uploadingPoster, setUploadingPoster] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [migratingPoster, setMigratingPoster] = useState(false)
  const [migratingData, setMigratingData] = useState(false)
  const stagedUploadUrlRef = useRef('')

  // Entries CRUD state
  const [entries, setEntries] = useState([])
  const [modalOpen, setModalOpen] = useState(false)
  const [editingEntryId, setEditingEntryId] = useState(null)
  const [entryForm, setEntryForm] = useState(() => getEmptyEntryForm(1))
  const [modalError, setModalError] = useState('')
  const [savingEntry, setSavingEntry] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [reorderingId, setReorderingId] = useState(null)

  // Live preview state
  const [previewOpen, setPreviewOpen] = useState(false)

  const applyLoadedResponse = useCallback((res) => {
    setSchemaMissing(Boolean(res.schemaMissing))

    if (res.error && !res.schemaMissing) {
      setError(res.error.message || 'Failed to load Global Recognition data.')
    }

    if (res.settings) {
      setSettingsForm({
        eyebrow: res.settings.eyebrow || DEFAULT_RECOGNITION_SETTINGS.eyebrow,
        heading: res.settings.heading || '',
        description: res.settings.description || '',
        poster_url: res.settings.poster_url || '',
        is_published: res.settings.is_published !== false,
      })
      setSavedPosterUrl(res.settings.poster_url || '')
    } else if (res.schemaMissing) {
      setSettingsForm({
        eyebrow: DEFAULT_RECOGNITION_SETTINGS.eyebrow,
        heading: DEFAULT_RECOGNITION_SETTINGS.heading,
        description: DEFAULT_RECOGNITION_SETTINGS.description,
        poster_url: DEFAULT_RECOGNITION_SETTINGS.poster_url,
        is_published: true,
      })
      setSavedPosterUrl(DEFAULT_RECOGNITION_SETTINGS.poster_url)
    }

    setEntries(res.entries || [])
    setLoading(false)
  }, [])

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    const res = await getAdminRecognition()
    applyLoadedResponse(res)
  }, [applyLoadedResponse])

  useEffect(() => {
    let active = true

    async function init() {
      const res = await getAdminRecognition()
      if (!active) return
      applyLoadedResponse(res)
    }

    init()
    return () => {
      active = false
    }
  }, [applyLoadedResponse])

  // Clean up any staged, unsaved poster upload if admin navigates away without saving
  useEffect(() => {
    return () => {
      if (stagedUploadUrlRef.current) {
        removeStorageImageByUrl(stagedUploadUrlRef.current, RECOGNITION_IMAGES_BUCKET).catch(
          () => {}
        )
        stagedUploadUrlRef.current = ''
      }
    }
  }, [])

  const needsPosterMigration =
    Boolean(settingsForm.poster_url) &&
    settingsForm.poster_url.startsWith('/assets/') &&
    !isSupabaseStorageUrl(settingsForm.poster_url, RECOGNITION_IMAGES_BUCKET)

  const missingLegacySeed =
    !schemaMissing && (!savedPosterUrl && entries.length < LEGACY_RECOGNITION_ENTRIES.length)

  async function handleSaveSettings(e) {
    e.preventDefault()
    if (!settingsForm.heading.trim()) {
      setError('Section heading cannot be empty.')
      return
    }

    setSavingSettings(true)
    setError('')
    setSuccess('')

    const previousSavedUrl = savedPosterUrl
    const nextUrl = settingsForm.poster_url

    const { data, error: saveErr } = await saveRecognitionSettings(settingsForm)
    if (saveErr) {
      setError(saveErr.message || 'Failed to save section settings.')
      setSavingSettings(false)
      return
    }

    // DB succeeded — any staged upload is now committed, and any replaced old Storage file can be removed
    stagedUploadUrlRef.current = ''
    if (
      previousSavedUrl &&
      previousSavedUrl !== nextUrl &&
      isSupabaseStorageUrl(previousSavedUrl, RECOGNITION_IMAGES_BUCKET)
    ) {
      await removeStorageImageByUrl(previousSavedUrl, RECOGNITION_IMAGES_BUCKET)
    }

    setSavedPosterUrl(data?.poster_url || nextUrl || '')
    setSuccess('Global Recognition section settings saved.')
    setSavingSettings(false)
    await loadData()
  }

  async function handleTogglePublish() {
    setTogglingPublish(true)
    setError('')
    setSuccess('')

    const nextPublished = !settingsForm.is_published
    const { error: saveErr } = await saveRecognitionSettings({
      ...settingsForm,
      is_published: nextPublished,
    })

    if (saveErr) {
      setError(saveErr.message || 'Failed to update publish status.')
      setTogglingPublish(false)
      return
    }

    setSettingsForm((prev) => ({ ...prev, is_published: nextPublished }))
    setSuccess(
      nextPublished
        ? 'Global Recognition section is now published on the public website.'
        : 'Global Recognition section is now hidden from the public website.'
    )
    setTogglingPublish(false)
  }

  async function handlePosterFileChange(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setError('')
    setSuccess('')
    setUploadingPoster(true)
    setUploadProgress(15)

    const { url, error: uploadErr } = await uploadRecognitionImage(file, {
      onProgress: (pct) => setUploadProgress(pct),
    })

    if (uploadErr || !url) {
      setError(uploadErr?.message || 'Poster upload failed.')
      setUploadingPoster(false)
      setUploadProgress(0)
      return
    }

    // If user uploaded an uncommitted preview earlier in this session, clean it up cleanly
    if (
      stagedUploadUrlRef.current &&
      stagedUploadUrlRef.current !== savedPosterUrl &&
      isSupabaseStorageUrl(stagedUploadUrlRef.current, RECOGNITION_IMAGES_BUCKET)
    ) {
      await removeStorageImageByUrl(stagedUploadUrlRef.current, RECOGNITION_IMAGES_BUCKET)
    }

    stagedUploadUrlRef.current = url
    setSettingsForm((prev) => ({ ...prev, poster_url: url }))
    setUploadingPoster(false)
    setUploadProgress(100)
    setSuccess('Poster uploaded to preview. Click "Save Section Settings" to apply it live.')
  }

  async function handleRemovePoster() {
    setError('')
    setSuccess('')

    const prevSaved = savedPosterUrl
    const stagedUrl = stagedUploadUrlRef.current

    // If removing an unsaved newly staged upload, simply restore none / delete staged
    if (stagedUrl && settingsForm.poster_url === stagedUrl) {
      await removeStorageImageByUrl(stagedUrl, RECOGNITION_IMAGES_BUCKET)
      stagedUploadUrlRef.current = ''
      setSettingsForm((prev) => ({ ...prev, poster_url: '' }))
      setSuccess('Poster removed from draft settings.')
      return
    }

    // Otherwise persist cleared poster_url to DB first, then delete Storage file
    setSavingSettings(true)
    const { error: saveErr } = await saveRecognitionSettings({
      ...settingsForm,
      poster_url: null,
    })

    if (saveErr) {
      setError(saveErr.message || 'Failed to remove poster.')
      setSavingSettings(false)
      return
    }

    if (prevSaved && isSupabaseStorageUrl(prevSaved, RECOGNITION_IMAGES_BUCKET)) {
      await removeStorageImageByUrl(prevSaved, RECOGNITION_IMAGES_BUCKET)
    }

    setSavedPosterUrl('')
    setSettingsForm((prev) => ({ ...prev, poster_url: '' }))
    setSavingSettings(false)
    setSuccess('Poster removed from settings and Storage.')
  }

  async function handleMigratePoster() {
    setMigratingPoster(true)
    setError('')
    setSuccess('')

    const { migrated, url, error: migErr } = await migrateRecognitionPosterToStorage(
      settingsForm.poster_url
    )

    if (migErr) {
      setError(migErr.message || 'Failed to migrate poster to Supabase Storage.')
      setMigratingPoster(false)
      return
    }

    if (url) {
      setSettingsForm((prev) => ({ ...prev, poster_url: url }))
      setSavedPosterUrl(url)
    }

    setSuccess(
      migrated
        ? 'Recognition poster migrated into Supabase Storage (`recognition-images`).'
        : 'Poster is already stored in Supabase Storage.'
    )
    setMigratingPoster(false)
  }

  async function handleImportLegacy() {
    setMigratingData(true)
    setError('')
    setSuccess('')

    const { insertedCount, skippedCount, error: migErr } = await migrateLegacyRecognition()
    if (migErr) {
      setError(migErr.message || 'Failed to import legacy Global Recognition entries.')
      setMigratingData(false)
      return
    }

    setSuccess(
      insertedCount > 0
        ? `Imported ${insertedCount} recognition entries (${skippedCount} already existed).`
        : 'All legacy Global Recognition records are already present.'
    )
    setMigratingData(false)
    await loadData()
  }

  function openAddEntryModal() {
    const maxOrder = entries.reduce((max, item) => Math.max(max, Number(item.display_order) || 0), 0)
    setEditingEntryId(null)
    setEntryForm(getEmptyEntryForm(maxOrder + 1))
    setModalError('')
    setModalOpen(true)
  }

  function openEditEntryModal(entry) {
    setEditingEntryId(entry.id)
    setEntryForm({
      academic_year: entry.academic_year || '',
      student_name: entry.student_name || '',
      display_order: Number(entry.display_order) || 0,
      is_current: Boolean(entry.is_current),
      is_active: entry.is_active !== false,
    })
    setModalError('')
    setModalOpen(true)
  }

  async function handleSaveEntry(e) {
    e.preventDefault()
    if (!entryForm.academic_year.trim() || !entryForm.student_name.trim()) {
      setModalError('Both Academic Year and Student Name are required.')
      return
    }

    setSavingEntry(true)
    setModalError('')
    setError('')
    setSuccess('')

    const res = editingEntryId
      ? await updateRecognitionEntry(editingEntryId, entryForm)
      : await createRecognitionEntry(entryForm)

    if (res.error) {
      setModalError(res.error.message || 'Failed to save entry.')
      setSavingEntry(false)
      return
    }

    setModalOpen(false)
    setSavingEntry(false)
    setSuccess(editingEntryId ? 'Recognition entry updated.' : 'Recognition entry added.')
    await loadData()
  }

  async function handleSetCurrent(id) {
    setError('')
    setSuccess('')
    const { error: curErr } = await setCurrentRecognitionEntry(id)
    if (curErr) {
      setError(curErr.message || 'Failed to update current year entry.')
      return
    }
    setSuccess('Updated current-year champion designation.')
    await loadData()
  }

  async function handleToggleEntryActive(entry) {
    setError('')
    setSuccess('')
    const { error: actErr } = await updateRecognitionEntry(entry.id, {
      is_active: !entry.is_active,
    })
    if (actErr) {
      setError(actErr.message || 'Failed to update entry visibility.')
      return
    }
    setSuccess(entry.is_active ? 'Entry hidden from public timeline.' : 'Entry enabled publicly.')
    await loadData()
  }

  async function handleMoveOrder(index, direction) {
    const targetIdx = index + direction
    if (targetIdx < 0 || targetIdx >= entries.length) return

    const current = entries[index]
    const neighbor = entries[targetIdx]
    const currentOrder = Number(current.display_order) || index + 1
    const neighborOrder = Number(neighbor.display_order) || targetIdx + 1

    setReorderingId(current.id)
    setError('')

    const nextForCurrent = currentOrder === neighborOrder ? targetIdx + 1 : neighborOrder
    const nextForNeighbor = currentOrder === neighborOrder ? index + 1 : currentOrder

    const [r1, r2] = await Promise.all([
      updateRecognitionEntry(current.id, { display_order: nextForCurrent }),
      updateRecognitionEntry(neighbor.id, { display_order: nextForNeighbor }),
    ])

    if (r1.error || r2.error) {
      setError(r1.error?.message || r2.error?.message || 'Failed to reorder entries.')
    }

    setReorderingId(null)
    await loadData()
  }

  async function handleConfirmDelete(id) {
    setError('')
    setSuccess('')
    const { error: delErr } = await deleteRecognitionEntry(id)
    if (delErr) {
      setError(delErr.message || 'Failed to delete entry.')
      return
    }
    setConfirmDeleteId(null)
    setSuccess('Recognition entry deleted.')
    await loadData()
  }

  const activePreviewEntries = entries.filter((item) => item.is_active !== false)

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 pb-1">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1>Global Recognition</h1>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                settingsForm.is_published ? 'admin-badge-success' : 'admin-badge-neutral'
              }`}
            >
              {settingsForm.is_published ? 'Published' : 'Hidden'}
            </span>
          </div>
          <p className="text-sm text-[var(--admin-text-secondary)] mt-1">
            Manage the &ldquo;Global Stage&rdquo; section heading, champion timeline entries, and poster.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen((v) => !v)}
            className="admin-btn-secondary inline-flex items-center gap-2 px-3.5 py-2 text-xs"
          >
            {previewOpen ? <EyeOff size={14} /> : <Eye size={14} />}
            <span>{previewOpen ? 'Hide Preview' : 'Preview Public Section'}</span>
          </button>

          {!schemaMissing && (missingLegacySeed || entries.length === 0) && (
            <button
              type="button"
              onClick={handleImportLegacy}
              disabled={migratingData}
              className="admin-btn-secondary inline-flex items-center gap-2 px-3.5 py-2 text-xs disabled:opacity-50"
            >
              {migratingData ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
              <span>Import Legacy Data</span>
            </button>
          )}

          {!schemaMissing && needsPosterMigration && (
            <button
              type="button"
              onClick={handleMigratePoster}
              disabled={migratingPoster}
              className="admin-btn-secondary inline-flex items-center gap-2 px-3.5 py-2 text-xs disabled:opacity-50"
            >
              {migratingPoster ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <CloudUpload size={14} />
              )}
              <span>Migrate Poster to Storage</span>
            </button>
          )}
        </div>
      </div>

      {/* Schema Missing Helper */}
      {schemaMissing && (
        <div role="alert" className="p-4 flex items-start gap-3 text-sm admin-alert-error">
          <AlertCircle size={18} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">Database setup required for Global Recognition</p>
            <p className="text-xs opacity-90">
              Run <code className="px-1.5 py-0.5 rounded bg-black/20">supabase/global_recognition_setup.sql</code> in
              the Supabase SQL Editor to create the tables, RLS policies,{' '}
              <code className="px-1.5 py-0.5 rounded bg-black/20">recognition-images</code> bucket, and default data.
              The public website is currently using the built-in fallback safely.
            </p>
          </div>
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

      {/* Optional Live Preview Panel */}
      {previewOpen && (
        <section
          aria-label="Public section preview"
          className="rounded-2xl border border-[#F64124]/30 bg-[#0B0B0B] p-5 sm:p-7 text-white"
        >
          <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-white/10">
            <span className="text-xs font-semibold uppercase tracking-wider text-white/60">
              Public Section Preview {!settingsForm.is_published && '(Currently Hidden from Visitors)'}
            </span>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="text-xs text-white/60 hover:text-white inline-flex items-center gap-1"
            >
              <X size={14} /> Close
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F64124]/10 border border-[#F64124]/30 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[#F64124] mb-3">
                <Trophy size={13} />
                <span>{settingsForm.eyebrow || 'Global Recognition'}</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-white mb-2.5">
                {settingsForm.heading || '5th Consecutive Year on the Global Stage!'}
              </h3>
              <p className="text-sm text-white/70 leading-relaxed mb-5 max-w-[56ch]">
                {settingsForm.description}
              </p>

              {activePreviewEntries.length === 0 ? (
                <p className="text-xs text-white/45 italic">No active timeline entries.</p>
              ) : (
                <div className="space-y-2.5 border-l border-white/15 pl-4">
                  {activePreviewEntries.map((item) => (
                    <div key={item.id || `${item.academic_year}-${item.student_name}`} className="flex flex-wrap items-center gap-2.5 text-sm">
                      <span
                        className={`w-2 h-2 rounded-full -ml-[20.5px] ${
                          item.is_current ? 'bg-[#F64124]' : 'bg-white/40'
                        }`}
                      />
                      <span
                        className={`font-semibold tabular-nums ${
                          item.is_current ? 'text-[#F64124]' : 'text-white/55'
                        }`}
                      >
                        {item.academic_year}
                      </span>
                      <span className="text-white/25">|</span>
                      <span className={item.is_current ? 'font-bold text-white' : 'font-medium text-white/85'}>
                        {item.student_name}
                      </span>
                      {item.is_current && (
                        <span className="px-2 py-0.5 rounded-full bg-[#F64124]/15 border border-[#F64124]/35 text-[0.65rem] font-bold uppercase tracking-wider text-[#F64124]">
                          CURRENT
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-[240px] rounded-xl bg-[#090909] border border-white/10 p-2 flex items-center justify-center aspect-[724/1024]">
                {settingsForm.poster_url ? (
                  <img
                    src={settingsForm.poster_url}
                    alt={settingsForm.heading || 'Recognition poster'}
                    className="w-full h-full object-contain rounded-lg"
                  />
                ) : (
                  <div className="text-center text-white/35 text-xs p-4">No poster configured</div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {loading ? (
        <div className="admin-card p-10 flex items-center justify-center">
          <Loader2 size={22} className="animate-spin text-[#F05A42]" aria-label="Loading Global Recognition" />
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Column: Section Heading, Description, Publish State & Poster */}
          <form onSubmit={handleSaveSettings} className="xl:col-span-5 admin-card p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--admin-border)]">
              <div>
                <h2>Section Content &amp; Poster</h2>
                <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                  Controls the heading, description, visibility, and featured poster.
                </p>
              </div>
              <button
                type="button"
                onClick={handleTogglePublish}
                disabled={togglingPublish || schemaMissing}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors disabled:opacity-50 ${
                  settingsForm.is_published
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                    : 'bg-[var(--admin-surface-subtle)] text-[var(--admin-text-secondary)] border-[var(--admin-border)] hover:border-[var(--admin-border-strong)]'
                }`}
              >
                {togglingPublish ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : settingsForm.is_published ? (
                  <Eye size={13} />
                ) : (
                  <EyeOff size={13} />
                )}
                <span>{settingsForm.is_published ? 'Published' : 'Unpublished'}</span>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="rec-eyebrow" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                  Badge Eyebrow
                </label>
                <input
                  id="rec-eyebrow"
                  type="text"
                  value={settingsForm.eyebrow}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, eyebrow: e.target.value }))}
                  placeholder="Global Recognition"
                  className="admin-input w-full px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="rec-heading" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                  Section Heading <span className="text-[#F05A42]">*</span>
                </label>
                <input
                  id="rec-heading"
                  type="text"
                  required
                  value={settingsForm.heading}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, heading: e.target.value }))}
                  placeholder="5th Consecutive Year on the Global Stage!"
                  className="admin-input w-full px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="rec-description" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                  Section Subtitle / Description
                </label>
                <textarea
                  id="rec-description"
                  rows={4}
                  value={settingsForm.description}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe the club's global stage achievement..."
                  className="admin-input w-full px-3 py-2 text-sm resize-y"
                />
              </div>

              {/* Poster Upload & Preview */}
              <div className="pt-1 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--admin-text-secondary)]">
                    Recognition Poster
                  </span>
                  {settingsForm.poster_url && (
                    <button
                      type="button"
                      onClick={handleRemovePoster}
                      disabled={savingSettings || schemaMissing}
                      className="text-xs text-red-400 hover:text-red-300 font-medium inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <Trash2 size={12} /> Remove Poster
                    </button>
                  )}
                </div>

                <div className="admin-well p-3 flex flex-col sm:flex-row items-center gap-4">
                  <div className="w-28 h-36 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-center overflow-hidden flex-shrink-0">
                    {settingsForm.poster_url ? (
                      <img
                        src={settingsForm.poster_url}
                        alt="Recognition poster preview"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <ImageIcon size={24} className="text-[var(--admin-text-muted)]" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
                    <label className="admin-btn-secondary inline-flex items-center gap-2 px-3 py-2 text-xs cursor-pointer">
                      {uploadingPoster ? (
                        <Loader2 size={14} className="animate-spin text-[#F05A42]" />
                      ) : (
                        <Upload size={14} className="text-[#F05A42]" />
                      )}
                      <span>
                        {uploadingPoster
                          ? `Uploading (${uploadProgress}%)`
                          : settingsForm.poster_url
                            ? 'Replace Poster Image'
                            : 'Upload Poster Image'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handlePosterFileChange}
                        disabled={uploadingPoster || schemaMissing}
                        className="sr-only"
                      />
                    </label>
                    <p className="text-[11px] text-[var(--admin-text-secondary)]">
                      JPG, PNG, or WebP up to 5 MB. Stored in{' '}
                      <code className="px-1 py-0.5 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]">
                        recognition-images
                      </code>
                      .
                    </p>
                    {settingsForm.poster_url && (
                      <p
                        className="text-[11px] text-[var(--admin-text-muted)] truncate"
                        title={settingsForm.poster_url}
                      >
                        {isSupabaseStorageUrl(settingsForm.poster_url, RECOGNITION_IMAGES_BUCKET)
                          ? 'Hosted on Supabase Storage'
                          : settingsForm.poster_url}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end">
              <button
                type="submit"
                disabled={savingSettings || uploadingPoster || schemaMissing}
                className="admin-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm disabled:opacity-50"
              >
                {savingSettings && <Loader2 size={15} className="animate-spin" />}
                <span>Save Section Settings</span>
              </button>
            </div>
          </form>

          {/* Right Column: Champions Timeline Entries CRUD */}
          <div className="xl:col-span-7 admin-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--admin-border)]">
              <div>
                <h2>Champion Timeline Entries ({entries.length})</h2>
                <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                  Ordered by Display Order. Only one entry can hold the CURRENT designation.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddEntryModal}
                disabled={schemaMissing}
                className="admin-btn-primary inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs sm:text-sm disabled:opacity-50"
              >
                <Plus size={15} />
                <span>Add Entry</span>
              </button>
            </div>

            {entries.length === 0 ? (
              <div className="admin-well p-8 text-center space-y-2">
                <Trophy size={26} className="mx-auto text-[var(--admin-text-muted)]" />
                <p className="text-sm font-medium text-[var(--admin-text)]">
                  No recognition entries yet
                </p>
                <p className="text-xs text-[var(--admin-text-muted)]">
                  Click &ldquo;Add Entry&rdquo; or &ldquo;Import Legacy Data&rdquo; to populate the timeline.
                </p>
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--admin-border)] text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
                        <th className="py-2.5 pr-3">Order</th>
                        <th className="py-2.5 px-3">Academic Year</th>
                        <th className="py-2.5 px-3">Student Name</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 pl-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--admin-border)] text-sm">
                      {entries.map((entry, idx) => (
                        <tr key={entry.id} className="hover:bg-[var(--admin-surface-subtle)] transition-colors">
                          <td className="py-3 pr-3 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <span className="w-6 text-xs font-semibold tabular-nums text-[var(--admin-text-secondary)]">
                                {entry.display_order}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleMoveOrder(idx, -1)}
                                disabled={idx === 0 || reorderingId === entry.id}
                                aria-label="Move up"
                                className="p-1 rounded text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] disabled:opacity-30"
                              >
                                <ArrowUp size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveOrder(idx, 1)}
                                disabled={idx === entries.length - 1 || reorderingId === entry.id}
                                aria-label="Move down"
                                className="p-1 rounded text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] disabled:opacity-30"
                              >
                                <ArrowDown size={13} />
                              </button>
                            </div>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap font-medium tabular-nums text-[var(--admin-text)]">
                            {entry.academic_year}
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-[var(--admin-text)]">
                                {entry.student_name}
                              </span>
                              {entry.is_current && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F05A42]/15 border border-[#F05A42]/35 text-[10px] font-bold uppercase tracking-wider text-[#F05A42]">
                                  CURRENT
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleEntryActive(entry)}
                                className={`px-2 py-0.5 rounded-full text-[11px] font-medium border transition-colors ${
                                  entry.is_active !== false
                                    ? 'admin-badge-success'
                                    : 'admin-badge-neutral'
                                }`}
                              >
                                {entry.is_active !== false ? 'Active' : 'Hidden'}
                              </button>
                              {!entry.is_current && (
                                <button
                                  type="button"
                                  onClick={() => handleSetCurrent(entry.id)}
                                  title="Mark as Current Year"
                                  className="px-2 py-0.5 rounded-md text-[11px] font-medium border border-[var(--admin-border)] text-[var(--admin-text-secondary)] hover:border-[#F05A42]/45 hover:text-[#F05A42] transition-colors"
                                >
                                  Set Current
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="py-3 pl-3 text-right whitespace-nowrap">
                            {confirmDeleteId === entry.id ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleConfirmDelete(entry.id)}
                                  className="px-2 py-1 rounded text-xs font-medium bg-red-600 text-white hover:bg-red-500"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 rounded text-xs text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditEntryModal(entry)}
                                  aria-label={`Edit ${entry.student_name}`}
                                  className="p-1.5 rounded-lg text-[var(--admin-text-secondary)] hover:text-[#F05A42] hover:bg-[var(--admin-surface-hover)]"
                                >
                                  <Pencil size={14} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(entry.id)}
                                  aria-label={`Delete ${entry.student_name}`}
                                  className="p-1.5 rounded-lg text-[var(--admin-text-secondary)] hover:text-red-400 hover:bg-red-500/10"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden space-y-3">
                  {entries.map((entry, idx) => (
                    <div
                      key={entry.id}
                      className="admin-well p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-semibold tabular-nums text-[var(--admin-text-secondary)]">
                              #{entry.display_order} · {entry.academic_year}
                            </span>
                            {entry.is_current && (
                              <span className="px-2 py-0.5 rounded-full bg-[#F05A42]/15 border border-[#F05A42]/35 text-[10px] font-bold uppercase text-[#F05A42]">
                                CURRENT
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-semibold text-[var(--admin-text)] mt-1">
                            {entry.student_name}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggleEntryActive(entry)}
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            entry.is_active !== false ? 'admin-badge-success' : 'admin-badge-neutral'
                          }`}
                        >
                          {entry.is_active !== false ? 'Active' : 'Hidden'}
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--admin-border)]">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveOrder(idx, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded border border-[var(--admin-border)] text-[var(--admin-text-secondary)] disabled:opacity-30"
                            aria-label="Move up"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveOrder(idx, 1)}
                            disabled={idx === entries.length - 1}
                            className="p-1.5 rounded border border-[var(--admin-border)] text-[var(--admin-text-secondary)] disabled:opacity-30"
                            aria-label="Move down"
                          >
                            <ArrowDown size={13} />
                          </button>
                          {!entry.is_current && (
                            <button
                              type="button"
                              onClick={() => handleSetCurrent(entry.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border border-[var(--admin-border)] text-[var(--admin-text-secondary)]"
                            >
                              <Star size={12} /> Set Current
                            </button>
                          )}
                        </div>

                        {confirmDeleteId === entry.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleConfirmDelete(entry.id)}
                              className="px-2.5 py-1 rounded text-xs bg-red-600 text-white"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 text-xs text-[var(--admin-text-muted)]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditEntryModal(entry)}
                              className="p-1.5 rounded border border-[var(--admin-border)] text-[var(--admin-text-secondary)]"
                              aria-label="Edit entry"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(entry.id)}
                              className="p-1.5 rounded border border-[var(--admin-border)] text-red-400"
                              aria-label="Delete entry"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Add / Edit Entry Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
          onClick={() => !savingEntry && setModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="recognition-entry-modal-title"
            className="admin-modal-panel w-full max-w-md p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--admin-border)]">
              <h2 id="recognition-entry-modal-title">
                {editingEntryId ? 'Edit Champion Entry' : 'Add Champion Entry'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={savingEntry}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]"
              >
                <X size={16} />
              </button>
            </div>

            {modalError && (
              <div role="alert" className="p-3 flex items-start gap-2 text-xs admin-alert-error">
                <AlertCircle size={15} className="flex-shrink-0 mt-0.5" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveEntry} className="space-y-4">
              <div>
                <label htmlFor="entry-year" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                  Academic Year <span className="text-[#F05A42]">*</span>
                </label>
                <input
                  id="entry-year"
                  type="text"
                  required
                  value={entryForm.academic_year}
                  onChange={(e) => setEntryForm((p) => ({ ...p, academic_year: e.target.value }))}
                  placeholder="e.g. 2026 – 2027"
                  className="admin-input w-full px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="entry-name" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                  Student Name <span className="text-[#F05A42]">*</span>
                </label>
                <input
                  id="entry-name"
                  type="text"
                  required
                  value={entryForm.student_name}
                  onChange={(e) => setEntryForm((p) => ({ ...p, student_name: e.target.value }))}
                  placeholder="e.g. Prithyanka SJ"
                  className="admin-input w-full px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="entry-order" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                  Display Order
                </label>
                <input
                  id="entry-order"
                  type="number"
                  min={0}
                  value={entryForm.display_order}
                  onChange={(e) =>
                    setEntryForm((p) => ({ ...p, display_order: Number(e.target.value) || 0 }))
                  }
                  className="admin-input w-full px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-2.5 pt-1">
                <label className="flex items-center gap-2.5 text-sm text-[var(--admin-text)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={entryForm.is_current}
                    onChange={(e) =>
                      setEntryForm((p) => ({
                        ...p,
                        is_current: e.target.checked,
                        is_active: e.target.checked ? true : p.is_active,
                      }))
                    }
                    className="rounded border-[var(--admin-border)] accent-[#F05A42]"
                  />
                  <span>Mark as Current Year (highlights with CURRENT badge)</span>
                </label>

                <label className="flex items-center gap-2.5 text-sm text-[var(--admin-text)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={entryForm.is_active}
                    onChange={(e) => setEntryForm((p) => ({ ...p, is_active: e.target.checked }))}
                    className="rounded border-[var(--admin-border)] accent-[#F05A42]"
                  />
                  <span>Active (Visible on public timeline)</span>
                </label>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={savingEntry}
                  className="admin-btn-secondary px-4 py-2 text-xs sm:text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEntry}
                  className="admin-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm disabled:opacity-50"
                >
                  {savingEntry && <Loader2 size={14} className="animate-spin" />}
                  <span>{editingEntryId ? 'Update Entry' : 'Add Entry'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
