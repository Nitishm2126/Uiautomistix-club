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
  User,
  Download,
  ExternalLink,
  ArrowUp,
  ArrowDown,
  CloudUpload,
} from 'lucide-react'
import {
  getAllTeamMembers,
  createTeamMember,
  updateTeamMember,
  deleteTeamMember,
  migrateLegacyTeamMembers,
  migrateTeamImagesToStorage,
} from '../../services/teamService'
import {
  TEAM_PHOTOS_BUCKET,
  uploadTeamPhoto,
  removeStorageImageByUrl,
  isSupabaseStorageUrl,
} from '../../services/storageService'
import {
  TEAM_SECTIONS,
  OFFICE_BEARER_DESIGNATIONS,
  MAGIC_CATEGORIES,
  MAGIC_ROLES,
  SCOPE_ROLES,
  LEGACY_TEAM_MEMBERS,
} from '../../data/legacyTeamMigration'

const SECTION_TABS = [
  { id: TEAM_SECTIONS.OFFICE_BEARERS, label: 'Office Bearers' },
  { id: TEAM_SECTIONS.MAGIC, label: 'MAGIC Team' },
  { id: TEAM_SECTIONS.SCOPE, label: 'SCOPE Team' },
]

function buildMemberKey(member) {
  return `${(member.section || '').trim().toLowerCase()}::${(member.category || '')
    .trim()
    .toLowerCase()}::${(member.name || '').trim().toLowerCase()}`
}

function normalizeScopeRole(section, role) {
  if (section === TEAM_SECTIONS.SCOPE && String(role || '').trim().toLowerCase() === 'caption') {
    return 'Captain'
  }
  return role || ''
}

function getDefaultForm(section, nextOrder = 1) {
  return {
    name: '',
    section,
    designation: section === TEAM_SECTIONS.OFFICE_BEARERS ? OFFICE_BEARER_DESIGNATIONS[0] : '',
    role:
      section === TEAM_SECTIONS.MAGIC
        ? MAGIC_ROLES[0]
        : section === TEAM_SECTIONS.SCOPE
        ? SCOPE_ROLES[0]
        : '',
    category: section === TEAM_SECTIONS.MAGIC ? 'existing' : '',
    year: '',
    department: '',
    image_url: '',
    linkedin_url: '',
    display_order: nextOrder,
    is_active: true,
  }
}

export default function AdminTeam() {
  const location = useLocation()
  const [members, setMembers] = useState([])
  const [activeTab, setActiveTab] = useState(TEAM_SECTIONS.OFFICE_BEARERS)
  const [magicCategoryFilter, setMagicCategoryFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadNotice, setUploadNotice] = useState('')
  const [migrating, setMigrating] = useState(false)
  const [migratingImages, setMigratingImages] = useState(false)
  const [migrationProgress, setMigrationProgress] = useState(null)
  const [reorderingId, setReorderingId] = useState(null)

  const [error, setError] = useState('')
  const [modalError, setModalError] = useState('')
  const [success, setSuccess] = useState('')

  const [formOpen, setFormOpen] = useState(() => Boolean(location.state?.openCreate))
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState(() => getDefaultForm(TEAM_SECTIONS.OFFICE_BEARERS, 1))
  const [originalImageUrl, setOriginalImageUrl] = useState('')
  const [previewObjectUrl, setPreviewObjectUrl] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const stagedUploadsRef = useRef([])

  const loadMembers = async () => {
    setLoading(true)
    setError('')
    const { data, error: fetchError } = await getAllTeamMembers()
    if (fetchError) {
      setError(
        fetchError.code === 'PGRST205'
          ? 'Table "public.team_members" does not exist yet. Run supabase/team_setup.sql in your Supabase SQL Editor.'
          : fetchError.message || 'Failed to load team members.'
      )
    } else {
      setMembers(data || [])
    }
    setLoading(false)
  }

  useEffect(() => {
    let active = true
    async function init() {
      const { data, error: fetchError } = await getAllTeamMembers()
      if (!active) return
      if (fetchError) {
        setError(
          fetchError.code === 'PGRST205'
            ? 'Table "public.team_members" does not exist yet. Run supabase/team_setup.sql in your Supabase SQL Editor.'
            : fetchError.message || 'Failed to load team members.'
        )
      } else {
        setMembers(data || [])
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
      if (e.key === 'Escape' && !saving && !uploadingPhoto) {
        const pendingUrls = stagedUploadsRef.current
        stagedUploadsRef.current = []
        pendingUrls.forEach((url) => {
          removeStorageImageByUrl(url, TEAM_PHOTOS_BUCKET)
        })
        setFormOpen(false)
        setEditingId(null)
        setOriginalImageUrl('')
        setUploadProgress(0)
        setUploadNotice('')
        setModalError('')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [formOpen, saving, uploadingPhoto])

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

  const getNextDisplayOrder = (section, category = null) => {
    const scoped = members.filter(
      (m) =>
        m.section === section &&
        (section !== TEAM_SECTIONS.MAGIC || !category || m.category === category)
    )
    if (scoped.length === 0) return 1
    return Math.max(...scoped.map((m) => Number(m.display_order) || 0)) + 1
  }

  const openCreateForm = () => {
    resetPreviewUrl()
    stagedUploadsRef.current = []
    const defaultCategory =
      activeTab === TEAM_SECTIONS.MAGIC
        ? magicCategoryFilter === 'prospective'
          ? 'prospective'
          : 'existing'
        : ''
    const nextOrder = getNextDisplayOrder(activeTab, defaultCategory || null)
    const initial = getDefaultForm(activeTab, nextOrder)
    if (defaultCategory) initial.category = defaultCategory
    setEditingId(null)
    setOriginalImageUrl('')
    setFormData(initial)
    setUploadProgress(0)
    setUploadNotice('')
    setModalError('')
    setError('')
    setSuccess('')
    setFormOpen(true)
  }

  const openEditForm = (member) => {
    resetPreviewUrl()
    stagedUploadsRef.current = []
    setEditingId(member.id)
    setOriginalImageUrl(member.image_url || '')
    setFormData({
      name: member.name || '',
      section: member.section || activeTab,
      designation: member.designation || member.department || '',
      role: normalizeScopeRole(member.section || activeTab, member.role),
      category: member.category || (member.section === TEAM_SECTIONS.MAGIC ? 'existing' : ''),
      year: member.year || '',
      department: member.department || member.designation || '',
      image_url: member.image_url || '',
      linkedin_url: member.linkedin_url || '',
      display_order: Number.isFinite(Number(member.display_order))
        ? Number(member.display_order)
        : 0,
      is_active: member.is_active !== false,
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
      removeStorageImageByUrl(url, TEAM_PHOTOS_BUCKET)
    })
    resetPreviewUrl()
    setFormOpen(false)
    setEditingId(null)
    setOriginalImageUrl('')
    setUploadProgress(0)
    setUploadNotice('')
    setModalError('')
  }

  const handlePhotoFileChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setModalError('')
    setUploadNotice('')
    resetPreviewUrl()
    const tempUrl = URL.createObjectURL(file)
    setPreviewObjectUrl(tempUrl)

    setUploadingPhoto(true)
    setUploadProgress(5)
    const { url, error: uploadError } = await uploadTeamPhoto(file, formData.section, {
      onProgress: (pct) => setUploadProgress(pct),
    })
    setUploadingPhoto(false)

    if (uploadError) {
      resetPreviewUrl()
      setUploadProgress(0)
      setModalError(
        uploadError.message ||
          'Photo upload failed. Ensure the "team-photos" storage bucket and admin policies exist.'
      )
      return
    }

    stagedUploadsRef.current = [...stagedUploadsRef.current, url]
    setFormData((prev) => ({ ...prev, image_url: url }))
    setUploadNotice('Photo uploaded to Supabase Storage. Save changes to apply.')
  }

  const handleClearPhoto = () => {
    resetPreviewUrl()
    setUploadProgress(0)
    setUploadNotice('')
    setFormData((prev) => ({ ...prev, image_url: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setModalError('')
    setError('')
    setSuccess('')

    const name = formData.name.trim()
    if (!name) {
      setModalError('Full Name is required.')
      return
    }

    if (uploadingPhoto) {
      setModalError('Please wait for the photo upload to finish.')
      return
    }

    const linkedin = formData.linkedin_url.trim()
    if (linkedin && !/^https?:\/\//i.test(linkedin)) {
      setModalError('LinkedIn URL must start with http:// or https://')
      return
    }

    const section = formData.section
    if (section === TEAM_SECTIONS.OFFICE_BEARERS && !formData.designation.trim()) {
      setModalError('Designation is required for Office Bearers.')
      return
    }
    if (section === TEAM_SECTIONS.MAGIC && !formData.role.trim()) {
      setModalError('MAGIC role is required.')
      return
    }
    if (section === TEAM_SECTIONS.SCOPE && !formData.role.trim()) {
      setModalError('SCOPE role is required.')
      return
    }

    const parsedOrder = Number.parseInt(String(formData.display_order), 10)
    const displayOrder = Number.isFinite(parsedOrder) && parsedOrder >= 0 ? parsedOrder : 0

    const payload = {
      name,
      section,
      role: section === TEAM_SECTIONS.OFFICE_BEARERS ? null : formData.role.trim() || null,
      category: section === TEAM_SECTIONS.MAGIC ? formData.category || 'existing' : null,
      year: section === TEAM_SECTIONS.MAGIC ? formData.year.trim() || null : null,
      department:
        section === TEAM_SECTIONS.OFFICE_BEARERS
          ? null
          : formData.department.trim() || null,
      designation:
        section === TEAM_SECTIONS.OFFICE_BEARERS
          ? formData.designation.trim() || null
          : section === TEAM_SECTIONS.SCOPE
          ? formData.department.trim() || null
          : null,
      image_url: formData.image_url.trim() || null,
      linkedin_url: section === TEAM_SECTIONS.SCOPE ? null : linkedin || null,
      display_order: displayOrder,
      is_active: Boolean(formData.is_active),
    }

    setSaving(true)
    if (editingId) {
      const { error: updateError } = await updateTeamMember(editingId, payload)
      if (updateError) {
        setModalError(updateError.message || 'Failed to update team member.')
        setSaving(false)
        return
      }
      if (originalImageUrl && originalImageUrl !== payload.image_url) {
        await removeStorageImageByUrl(originalImageUrl, TEAM_PHOTOS_BUCKET)
      }
      setSuccess('Team member updated successfully.')
    } else {
      const { error: createError } = await createTeamMember(payload)
      if (createError) {
        setModalError(createError.message || 'Failed to add team member.')
        setSaving(false)
        return
      }
      setSuccess('Team member added successfully.')
    }

    setSaving(false)
    closeForm({ keepSavedUrl: payload.image_url || '' })
    await loadMembers()
  }

  const handleToggleActive = async (member) => {
    setError('')
    setSuccess('')
    const nextActive = !member.is_active
    const { error: updateError } = await updateTeamMember(member.id, { is_active: nextActive })
    if (updateError) {
      setError(updateError.message || 'Failed to update member status.')
      return
    }
    setMembers((prev) =>
      prev.map((item) => (item.id === member.id ? { ...item, is_active: nextActive } : item))
    )
    setSuccess(nextActive ? `${member.name} activated.` : `${member.name} deactivated.`)
  }

  const handleDelete = async (id) => {
    setError('')
    setSuccess('')
    const targetMember = members.find((item) => item.id === id)
    const { error: deleteError } = await deleteTeamMember(id)
    if (deleteError) {
      setError(deleteError.message || 'Failed to delete member.')
      return
    }
    if (targetMember?.image_url) {
      await removeStorageImageByUrl(targetMember.image_url, TEAM_PHOTOS_BUCKET)
    }
    setMembers((prev) => prev.filter((item) => item.id !== id))
    setConfirmDeleteId(null)
    setSuccess('Team member deleted.')
  }

  const handleMoveOrder = async (list, index, direction) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= list.length) return

    const current = list[index]
    const neighbor = list[targetIndex]
    const currentOrder = Number(current.display_order) || 0
    const neighborOrder = Number(neighbor.display_order) || 0

    const nextCurrentOrder = currentOrder === neighborOrder ? targetIndex + 1 : neighborOrder
    const nextNeighborOrder = currentOrder === neighborOrder ? index + 1 : currentOrder

    setError('')
    setReorderingId(current.id)
    const [res1, res2] = await Promise.all([
      updateTeamMember(current.id, { display_order: nextCurrentOrder }),
      updateTeamMember(neighbor.id, { display_order: nextNeighborOrder }),
    ])
    setReorderingId(null)

    if (res1.error || res2.error) {
      setError(res1.error?.message || res2.error?.message || 'Failed to update display order.')
      return
    }

    await loadMembers()
  }

  const handleMigrateLegacy = async () => {
    setError('')
    setSuccess('')
    setMigrating(true)
    const { insertedCount, skippedCount, error: migrateError } = await migrateLegacyTeamMembers()
    setMigrating(false)

    if (migrateError) {
      setError(
        migrateError.code === 'PGRST205'
          ? 'Table "public.team_members" does not exist yet. Run supabase/team_setup.sql in your Supabase SQL Editor first.'
          : migrateError.message || 'Failed to import website team members.'
      )
      return
    }

    if (insertedCount === 0) {
      setSuccess(`All ${skippedCount} existing website team members are already in Supabase.`)
    } else {
      setSuccess(
        `Imported ${insertedCount} existing website team member${insertedCount === 1 ? '' : 's'} into Supabase (${skippedCount} already existed).`
      )
      await loadMembers()
    }
  }

  const handleMigrateTeamImages = async () => {
    setError('')
    setSuccess('')
    setMigratingImages(true)
    setMigrationProgress({ current: 0, total: localTeamPhotosCount, name: '' })
    const result = await migrateTeamImagesToStorage((prog) => setMigrationProgress(prog))
    setMigratingImages(false)
    setMigrationProgress(null)

    if (result.errors.length > 0) {
      setError(`Photo migration encountered errors: ${result.errors.join(' | ')}`)
    }
    if (result.migrated > 0) {
      setSuccess(
        `Migrated ${result.migrated} of ${result.total} team photo${result.total === 1 ? '' : 's'} to Supabase Storage ("team-photos").`
      )
      await loadMembers()
    } else if (result.errors.length === 0) {
      setSuccess('All existing team photos already use Supabase Storage.')
    }
  }

  const existingKeys = new Set(members.map(buildMemberKey))
  const missingLegacyCount = LEGACY_TEAM_MEMBERS.filter(
    (item) => !existingKeys.has(buildMemberKey(item))
  ).length

  const localTeamPhotosCount = members.filter(
    (m) => m.image_url && !isSupabaseStorageUrl(m.image_url, TEAM_PHOTOS_BUCKET) && m.image_url.startsWith('/assets/team/')
  ).length

  const filteredMembers = members.filter((item) => {
    if (item.section !== activeTab) return false
    if (activeTab === TEAM_SECTIONS.MAGIC && magicCategoryFilter !== 'all') {
      return item.category === magicCategoryFilter
    }
    return true
  })

  const sectionCounts = {
    [TEAM_SECTIONS.OFFICE_BEARERS]: members.filter(
      (m) => m.section === TEAM_SECTIONS.OFFICE_BEARERS
    ).length,
    [TEAM_SECTIONS.MAGIC]: members.filter((m) => m.section === TEAM_SECTIONS.MAGIC).length,
    [TEAM_SECTIONS.SCOPE]: members.filter((m) => m.section === TEAM_SECTIONS.SCOPE).length,
  }

  const activePreviewUrl = previewObjectUrl || formData.image_url

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1>Manage Team</h1>
          <p className="text-sm text-[var(--admin-text-secondary)] mt-1">
            Manage Office Bearers, MAGIC, and SCOPE members shown on the public website.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {localTeamPhotosCount > 0 && (
            <button
              type="button"
              onClick={handleMigrateTeamImages}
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
                  : `Migrate Photos to Storage (${localTeamPhotosCount})`}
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
              <span>Import Website Team ({missingLegacyCount})</span>
            </button>
          )}

          <button
            type="button"
            onClick={openCreateForm}
            className="px-4 py-2.5 text-sm admin-btn-primary"
          >
            <Plus size={16} aria-hidden="true" />
            <span>Add Member</span>
          </button>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Team sections"
          className="admin-card inline-flex flex-wrap items-center gap-1 p-1 rounded-xl"
        >
          {SECTION_TABS.map((tab) => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.id)
                  setConfirmDeleteId(null)
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                  active
                    ? 'bg-[#F05A42] text-white'
                    : 'text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-hover)]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-xs px-1.5 py-0.5 rounded-full tabular-nums ${
                    active
                      ? 'bg-black/25 text-white'
                      : 'bg-[var(--admin-surface-subtle)] text-[var(--admin-text-secondary)]'
                  }`}
                >
                  {sectionCounts[tab.id] || 0}
                </span>
              </button>
            )
          })}
        </div>

        {activeTab === TEAM_SECTIONS.MAGIC && (
          <div className="admin-card inline-flex items-center gap-1 p-1 rounded-xl">
            {[
              { value: 'all', label: 'All' },
              { value: 'existing', label: 'Existing' },
              { value: 'prospective', label: 'Prospective' },
            ].map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => setMagicCategoryFilter(filter.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 ${
                  magicCategoryFilter === filter.value
                    ? 'bg-[var(--admin-accent-soft)] text-[#F05A42] font-semibold'
                    : 'text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)]'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Feedback Alerts */}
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

      {/* Members List */}
      <div className="admin-card overflow-hidden">
        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-[var(--admin-text-secondary)]">
            <Loader2 size={18} className="animate-spin text-[#F05A42]" />
            <span>Loading team members...</span>
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-3">
            <p className="text-sm text-[var(--admin-text-secondary)]">
              No members found in this section yet.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={openCreateForm}
                className="px-4 py-2 text-sm admin-btn-primary"
              >
                <Plus size={15} aria-hidden="true" />
                <span>Add Member</span>
              </button>
              {missingLegacyCount > 0 && (
                <button
                  type="button"
                  onClick={handleMigrateLegacy}
                  disabled={migrating}
                  className="px-4 py-2 text-sm admin-btn-secondary disabled:opacity-60"
                >
                  <Download size={15} className="text-[#F05A42]" aria-hidden="true" />
                  <span>Import Website Team</span>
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
                    <th className="py-3 px-4 font-semibold">Order</th>
                    <th className="py-3 px-4 font-semibold">Member</th>
                    <th className="py-3 px-4 font-semibold">
                      {activeTab === TEAM_SECTIONS.OFFICE_BEARERS ? 'Designation' : 'Role'}
                    </th>
                    {activeTab === TEAM_SECTIONS.MAGIC && (
                      <th className="py-3 px-4 font-semibold">Category & Year</th>
                    )}
                    {activeTab === TEAM_SECTIONS.SCOPE && (
                      <th className="py-3 px-4 font-semibold">Department / Title</th>
                    )}
                    {activeTab !== TEAM_SECTIONS.SCOPE && (
                      <th className="py-3 px-4 font-semibold">LinkedIn</th>
                    )}
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-divider)] text-sm">
                  {filteredMembers.map((member, index) => {
                    const roleOrDesignation =
                      activeTab === TEAM_SECTIONS.OFFICE_BEARERS
                        ? member.designation || '—'
                        : normalizeScopeRole(activeTab, member.role) || '—'

                    return (
                      <tr key={member.id} className="hover:bg-[var(--admin-surface-hover)]/55 transition-colors duration-150">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <span className="w-6 text-xs font-semibold tabular-nums text-[var(--admin-text-secondary)]">
                              {member.display_order ?? 0}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleMoveOrder(filteredMembers, index, -1)}
                              disabled={index === 0 || reorderingId === member.id}
                              className="p-1 rounded text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-hover)] disabled:opacity-25"
                              aria-label={`Move ${member.name} up`}
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveOrder(filteredMembers, index, 1)}
                              disabled={
                                index === filteredMembers.length - 1 ||
                                reorderingId === member.id
                              }
                              className="p-1 rounded text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-hover)] disabled:opacity-25"
                              aria-label={`Move ${member.name} down`}
                            >
                              <ArrowDown size={13} />
                            </button>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3 min-w-0">
                            {member.image_url ? (
                              <img
                                src={member.image_url}
                                alt={member.name}
                                className="w-10 h-10 rounded-full object-cover border border-[#F05A42]/35 flex-shrink-0 bg-[var(--admin-surface-subtle)]"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full border border-[var(--admin-border-strong)] bg-[var(--admin-surface-subtle)] flex items-center justify-center flex-shrink-0">
                                <User size={15} className="text-[var(--admin-text-muted)]" aria-hidden="true" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold text-[var(--admin-text)] truncate max-w-[200px]">
                                {member.name}
                              </p>
                              {activeTab === TEAM_SECTIONS.MAGIC && member.department && (
                                <p className="text-xs text-[var(--admin-text-muted)] truncate">
                                  {member.department}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold admin-badge-accent">
                            {roleOrDesignation}
                          </span>
                        </td>

                        {activeTab === TEAM_SECTIONS.MAGIC && (
                          <td className="py-3.5 px-4 text-xs text-[var(--admin-text-secondary)] whitespace-nowrap">
                            <span className="capitalize font-medium text-[var(--admin-text)]">
                              {member.category || 'existing'}
                            </span>
                            {member.year ? ` · ${member.year}` : ''}
                          </td>
                        )}

                        {activeTab === TEAM_SECTIONS.SCOPE && (
                          <td className="py-3.5 px-4 text-xs text-[var(--admin-text-secondary)] max-w-[220px] truncate">
                            {member.department || member.designation || '—'}
                          </td>
                        )}

                        {activeTab !== TEAM_SECTIONS.SCOPE && (
                          <td className="py-3.5 px-4">
                            {member.linkedin_url ? (
                              <a
                                href={member.linkedin_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--admin-info-link)] hover:underline"
                              >
                                <span>Profile</span>
                                <ExternalLink size={12} aria-hidden="true" />
                              </a>
                            ) : (
                              <span className="text-xs text-[var(--admin-text-muted)]">Not set</span>
                            )}
                          </td>
                        )}

                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(member)}
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold transition-colors duration-150 ${
                              member.is_active ? 'admin-badge-success' : 'admin-badge-neutral'
                            }`}
                          >
                            {member.is_active ? 'Active' : 'Inactive'}
                          </button>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEditForm(member)}
                              className="p-2 rounded-lg text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-hover)] transition-colors duration-150"
                              aria-label={`Edit ${member.name}`}
                            >
                              <Pencil size={15} />
                            </button>

                            {confirmDeleteId === member.id ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleDelete(member.id)}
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
                                onClick={() => setConfirmDeleteId(member.id)}
                                className="p-2 rounded-lg text-[var(--admin-text-secondary)] hover:text-red-500 hover:bg-red-500/10 transition-colors duration-150"
                                aria-label={`Delete ${member.name}`}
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
              {filteredMembers.map((member, index) => {
                const roleOrDesignation =
                  activeTab === TEAM_SECTIONS.OFFICE_BEARERS
                    ? member.designation || '—'
                    : normalizeScopeRole(activeTab, member.role) || '—'

                return (
                  <div key={member.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {member.image_url ? (
                          <img
                            src={member.image_url}
                            alt={member.name}
                            className="w-11 h-11 rounded-full object-cover border border-[#F05A42]/35 flex-shrink-0 bg-[var(--admin-surface-subtle)]"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-full border border-[var(--admin-border-strong)] bg-[var(--admin-surface-subtle)] flex items-center justify-center flex-shrink-0">
                            <User size={16} className="text-[var(--admin-text-muted)]" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-[var(--admin-text)] truncate">{member.name}</h3>
                          <p className="text-xs text-[#F05A42] font-medium mt-0.5">
                            {roleOrDesignation}
                            <span className="text-[var(--admin-text-muted)] font-normal">
                              {' '}
                              · Order #{member.display_order ?? 0}
                            </span>
                          </p>
                          {activeTab === TEAM_SECTIONS.MAGIC && (
                            <p className="text-xs text-[var(--admin-text-secondary)] capitalize mt-0.5">
                              {member.category || 'existing'}
                              {member.year ? ` · ${member.year}` : ''}
                              {member.department ? ` · ${member.department}` : ''}
                            </p>
                          )}
                          {activeTab === TEAM_SECTIONS.SCOPE &&
                            (member.department || member.designation) && (
                              <p className="text-xs text-[var(--admin-text-secondary)] mt-0.5">
                                {member.department || member.designation}
                              </p>
                            )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleActive(member)}
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold flex-shrink-0 ${
                          member.is_active ? 'admin-badge-success' : 'admin-badge-neutral'
                        }`}
                      >
                        {member.is_active ? 'Active' : 'Inactive'}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleMoveOrder(filteredMembers, index, -1)}
                          disabled={index === 0 || reorderingId === member.id}
                          className="p-1.5 rounded-lg bg-[var(--admin-surface-subtle)] border border-[var(--admin-border)] text-[var(--admin-text-secondary)] disabled:opacity-25"
                          aria-label={`Move ${member.name} up`}
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveOrder(filteredMembers, index, 1)}
                          disabled={
                            index === filteredMembers.length - 1 || reorderingId === member.id
                          }
                          className="p-1.5 rounded-lg bg-[var(--admin-surface-subtle)] border border-[var(--admin-border)] text-[var(--admin-text-secondary)] disabled:opacity-25"
                          aria-label={`Move ${member.name} down`}
                        >
                          <ArrowDown size={13} />
                        </button>
                        {member.linkedin_url && (
                          <a
                            href={member.linkedin_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 ml-1 text-xs font-medium text-[var(--admin-info-link)] hover:underline"
                          >
                            <span>LinkedIn</span>
                            <ExternalLink size={11} aria-hidden="true" />
                          </a>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditForm(member)}
                          className="px-3 py-1.5 text-xs admin-btn-secondary"
                        >
                          <Pencil size={13} />
                          <span>Edit</span>
                        </button>

                        {confirmDeleteId === member.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDelete(member.id)}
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
                            onClick={() => setConfirmDeleteId(member.id)}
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

      {/* Add / Edit Member Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px] overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="team-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving && !uploadingPhoto) {
              closeForm()
            }
          }}
        >
          <div className="w-full max-w-xl admin-modal-panel overflow-hidden my-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--admin-border)]">
              <h2 id="team-modal-title">
                {editingId ? 'Edit Team Member' : 'Add Team Member'}
              </h2>
              <button
                type="button"
                onClick={closeForm}
                disabled={saving || uploadingPhoto}
                className="p-1.5 rounded-lg text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-hover)] disabled:opacity-50"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[82dvh] overflow-y-auto">
              {modalError && (
                <div role="alert" className="p-3 flex items-start gap-2 text-xs admin-alert-error">
                  <AlertCircle size={15} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Team Section */}
                <div>
                  <label htmlFor="member-section" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                    Team Section *
                  </label>
                  <select
                    id="member-section"
                    value={formData.section}
                    onChange={(e) => {
                      const nextSec = e.target.value
                      setFormData((prev) => ({
                        ...prev,
                        section: nextSec,
                        designation:
                          nextSec === TEAM_SECTIONS.OFFICE_BEARERS
                            ? prev.designation || OFFICE_BEARER_DESIGNATIONS[0]
                            : '',
                        role:
                          nextSec === TEAM_SECTIONS.MAGIC
                            ? MAGIC_ROLES.includes(prev.role)
                              ? prev.role
                              : MAGIC_ROLES[0]
                            : nextSec === TEAM_SECTIONS.SCOPE
                            ? SCOPE_ROLES.includes(prev.role)
                              ? prev.role
                              : SCOPE_ROLES[0]
                            : '',
                        category:
                          nextSec === TEAM_SECTIONS.MAGIC ? prev.category || 'existing' : '',
                      }))
                    }}
                    className="admin-input px-3.5 py-2.5 text-sm"
                  >
                    <option value={TEAM_SECTIONS.OFFICE_BEARERS}>Office Bearers</option>
                    <option value={TEAM_SECTIONS.MAGIC}>MAGIC Team</option>
                    <option value={TEAM_SECTIONS.SCOPE}>SCOPE Team</option>
                  </select>
                </div>

                {/* Display Order */}
                <div>
                  <label htmlFor="member-order" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                    Display Order
                  </label>
                  <input
                    id="member-order"
                    type="number"
                    min={0}
                    value={formData.display_order}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, display_order: e.target.value }))
                    }
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                {/* Full Name */}
                <div className="sm:col-span-2">
                  <label htmlFor="member-name" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="member-name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder={
                      formData.section === TEAM_SECTIONS.SCOPE
                        ? 'e.g., Dr. S. Bairavel'
                        : 'e.g., Bala Murugan'
                    }
                    className="admin-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                {/* Section-Specific Fields: Office Bearers */}
                {formData.section === TEAM_SECTIONS.OFFICE_BEARERS && (
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="member-designation"
                      className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5"
                    >
                      Designation *
                    </label>
                    <input
                      id="member-designation"
                      list="office-bearer-designations"
                      type="text"
                      required
                      value={formData.designation}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, designation: e.target.value }))
                      }
                      placeholder="Select or enter designation"
                      className="admin-input px-3.5 py-2.5 text-sm"
                    />
                    <datalist id="office-bearer-designations">
                      {OFFICE_BEARER_DESIGNATIONS.map((item) => (
                        <option key={item} value={item} />
                      ))}
                    </datalist>
                  </div>
                )}

                {/* Section-Specific Fields: MAGIC */}
                {formData.section === TEAM_SECTIONS.MAGIC && (
                  <>
                    <div>
                      <label
                        htmlFor="member-category"
                        className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5"
                      >
                        Category *
                      </label>
                      <select
                        id="member-category"
                        value={formData.category}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, category: e.target.value }))
                        }
                        className="admin-input px-3.5 py-2.5 text-sm"
                      >
                        {MAGIC_CATEGORIES.map((cat) => (
                          <option key={cat.value} value={cat.value}>
                            {cat.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="member-magic-role"
                        className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5"
                      >
                        MAGIC Role *
                      </label>
                      <select
                        id="member-magic-role"
                        value={formData.role}
                        onChange={(e) => setFormData((prev) => ({ ...prev, role: e.target.value }))}
                        className="admin-input px-3.5 py-2.5 text-sm"
                      >
                        {MAGIC_ROLES.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="member-year" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                        Year
                      </label>
                      <input
                        id="member-year"
                        type="text"
                        value={formData.year}
                        onChange={(e) => setFormData((prev) => ({ ...prev, year: e.target.value }))}
                        placeholder="e.g., 3rd Year or 2nd Year"
                        className="admin-input px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label htmlFor="member-dept" className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                        Department
                      </label>
                      <input
                        id="member-dept"
                        type="text"
                        value={formData.department}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, department: e.target.value }))
                        }
                        placeholder="e.g., CSE, IT, ECE, AIML, IoT"
                        className="admin-input px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </>
                )}

                {/* Section-Specific Fields: SCOPE */}
                {formData.section === TEAM_SECTIONS.SCOPE && (
                  <>
                    <div>
                      <label
                        htmlFor="member-scope-role"
                        className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5"
                      >
                        SCOPE Role *
                      </label>
                      <select
                        id="member-scope-role"
                        value={formData.role}
                        onChange={(e) => setFormData((prev) => ({ ...prev, role: e.target.value }))}
                        className="admin-input px-3.5 py-2.5 text-sm"
                      >
                        {SCOPE_ROLES.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="member-scope-dept"
                        className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5"
                      >
                        Department / Designation
                      </label>
                      <input
                        id="member-scope-dept"
                        type="text"
                        value={formData.department}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            department: e.target.value,
                            designation: e.target.value,
                          }))
                        }
                        placeholder="e.g., Professor / IoT"
                        className="admin-input px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </>
                )}

                {/* LinkedIn URL (Office Bearers & MAGIC) */}
                {formData.section !== TEAM_SECTIONS.SCOPE && (
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="member-linkedin"
                      className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5"
                    >
                      LinkedIn URL
                    </label>
                    <input
                      id="member-linkedin"
                      type="url"
                      value={formData.linkedin_url}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, linkedin_url: e.target.value }))
                      }
                      placeholder="https://www.linkedin.com/in/..."
                      className="admin-input px-3.5 py-2.5 text-sm"
                    />
                  </div>
                )}

                {/* Profile Photo Upload + Preview */}
                <div className="sm:col-span-2 space-y-2.5">
                  <span className="block text-xs font-medium text-[var(--admin-text-secondary)]">Profile Photo</span>

                  <div className="flex flex-col sm:flex-row gap-3.5 items-center sm:items-start">
                    <div className="w-20 h-20 rounded-full border-2 border-[#F05A42]/35 bg-[var(--admin-surface-subtle)] overflow-hidden flex items-center justify-center flex-shrink-0">
                      {activePreviewUrl ? (
                        <img
                          src={activePreviewUrl}
                          alt="Member preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User size={24} className="text-[var(--admin-text-muted)]" aria-hidden="true" />
                      )}
                    </div>

                    <div className="flex-1 w-full space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <label
                          htmlFor="member-photo-file"
                          className={`px-3 py-2 text-xs admin-btn-secondary cursor-pointer ${
                            uploadingPhoto ? 'opacity-60 pointer-events-none' : ''
                          }`}
                        >
                          {uploadingPhoto ? (
                            <Loader2 size={14} className="animate-spin text-[#F05A42]" />
                          ) : (
                            <Upload size={14} className="text-[#F05A42]" aria-hidden="true" />
                          )}
                          <span>
                            {uploadingPhoto
                              ? 'Uploading Photo...'
                              : formData.image_url
                              ? 'Replace Photo'
                              : 'Upload Photo'}
                          </span>
                          <input
                            id="member-photo-file"
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                            onChange={handlePhotoFileChange}
                            className="sr-only"
                          />
                        </label>

                        {activePreviewUrl && (
                          <button
                            type="button"
                            onClick={handleClearPhoto}
                            disabled={uploadingPhoto}
                            className="px-3 py-2 rounded-lg text-xs admin-btn-secondary hover:text-red-500"
                          >
                            Remove Photo
                          </button>
                        )}
                      </div>

                      {uploadingPhoto && (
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

                      {uploadNotice && !uploadingPhoto && (
                        <p className="text-[11px] text-[var(--admin-success-text)]">{uploadNotice}</p>
                      )}

                      <p className="text-[11px] text-[var(--admin-text-muted)]">
                        Accepted: JPG, JPEG, PNG, WebP (max 5 MB).
                      </p>

                      <input
                        id="member-photo-url"
                        type="text"
                        value={formData.image_url}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, image_url: e.target.value }))
                        }
                        placeholder="Supabase Storage URL or /assets/team/... path"
                        aria-label="Profile Photo URL"
                        className="admin-input px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* Active Checkbox */}
                <div className="sm:col-span-2 flex items-center gap-2.5 pt-1">
                  <input
                    id="member-active"
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, is_active: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#F05A42] rounded cursor-pointer"
                  />
                  <label htmlFor="member-active" className="text-sm text-[var(--admin-text)] cursor-pointer">
                    Active (visible on the public Team page)
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving || uploadingPhoto}
                  className="px-4 py-2 text-sm admin-btn-secondary disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingPhoto}
                  className="px-4 py-2 text-sm admin-btn-primary disabled:opacity-60"
                >
                  {saving && <Loader2 size={15} className="animate-spin" />}
                  <span>{editingId ? 'Save Changes' : 'Save Member'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
