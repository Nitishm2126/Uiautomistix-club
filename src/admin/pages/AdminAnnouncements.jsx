import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Plus, Pencil, Trash2, Loader2, AlertCircle, CheckCircle2, X } from 'lucide-react'
import {
  getAllAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} from '../../services/announcementsService'

const EMPTY_FORM = {
  title: '',
  description: '',
  is_active: true,
}

export default function AdminAnnouncements() {
  const location = useLocation()
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [modalError, setModalError] = useState('')
  const [success, setSuccess] = useState('')

  const [formOpen, setFormOpen] = useState(() => Boolean(location.state?.openCreate))
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  const loadAnnouncements = async () => {
    setLoading(true)
    setError('')
    const { data, error: fetchError } = await getAllAnnouncements()
    if (fetchError) {
      setError(fetchError.message || 'Failed to load announcements.')
    } else {
      setAnnouncements(data || [])
    }
    setLoading(false)
  }

  useEffect(() => {
    let active = true
    async function init() {
      const { data, error: fetchError } = await getAllAnnouncements()
      if (!active) return
      if (fetchError) {
        setError(fetchError.message || 'Failed to load announcements.')
      } else {
        setAnnouncements(data || [])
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
      if (e.key === 'Escape' && !saving) {
        setFormOpen(false)
        setEditingId(null)
        setFormData(EMPTY_FORM)
        setModalError('')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [formOpen, saving])

  const openCreateForm = () => {
    setEditingId(null)
    setFormData(EMPTY_FORM)
    setModalError('')
    setError('')
    setSuccess('')
    setFormOpen(true)
  }

  const openEditForm = (item) => {
    setEditingId(item.id)
    setFormData({
      title: item.title || '',
      description: item.description || '',
      is_active: Boolean(item.is_active),
    })
    setModalError('')
    setError('')
    setSuccess('')
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditingId(null)
    setFormData(EMPTY_FORM)
    setModalError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setModalError('')
    setError('')
    setSuccess('')

    const title = formData.title.trim()
    const description = formData.description.trim()
    if (!title) {
      setModalError('Announcement Title is required.')
      return
    }
    if (!description) {
      setModalError('Announcement Description is required.')
      return
    }

    const payload = {
      title,
      description,
      is_active: Boolean(formData.is_active),
    }

    setSaving(true)
    if (editingId) {
      const { error: updateError } = await updateAnnouncement(editingId, payload)
      if (updateError) {
        setModalError(updateError.message || 'Failed to update announcement.')
        setSaving(false)
        return
      }
      setSuccess('Announcement updated successfully.')
    } else {
      const { error: createError } = await createAnnouncement(payload)
      if (createError) {
        setModalError(createError.message || 'Failed to create announcement.')
        setSaving(false)
        return
      }
      setSuccess('Announcement created successfully.')
    }

    setSaving(false)
    closeForm()
    await loadAnnouncements()
  }

  const handleToggleActive = async (item) => {
    setError('')
    setSuccess('')
    const nextActive = !item.is_active
    const { error: updateError } = await updateAnnouncement(item.id, {
      is_active: nextActive,
    })
    if (updateError) {
      setError(updateError.message || 'Failed to update announcement status.')
      return
    }
    setAnnouncements((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, is_active: nextActive } : row))
    )
    setSuccess(nextActive ? 'Announcement activated.' : 'Announcement deactivated.')
  }

  const handleDelete = async (id) => {
    setError('')
    setSuccess('')
    const { error: deleteError } = await deleteAnnouncement(id)
    if (deleteError) {
      setError(deleteError.message || 'Failed to delete announcement.')
      return
    }
    setAnnouncements((prev) => prev.filter((row) => row.id !== id))
    setConfirmDeleteId(null)
    setSuccess('Announcement deleted.')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1>Announcements</h1>
          <p className="text-sm text-[var(--admin-text-secondary)] mt-1">
            Create, edit, activate, or deactivate club announcements displayed on the public site.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="px-4 py-2.5 text-sm admin-btn-primary self-start sm:self-auto"
        >
          <Plus size={16} aria-hidden="true" />
          <span>Add Announcement</span>
        </button>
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
            <span>Loading announcements...</span>
          </div>
        ) : announcements.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-3">
            <p className="text-sm text-[var(--admin-text-secondary)]">
              No announcements found. Click Add Announcement to create one.
            </p>
            <button
              type="button"
              onClick={openCreateForm}
              className="px-4 py-2 text-sm admin-btn-primary"
            >
              <Plus size={15} aria-hidden="true" />
              <span>Add Announcement</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[var(--admin-divider)]">
            {announcements.map((item) => (
              <div
                key={item.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-[var(--admin-surface-hover)]/50 transition-colors duration-150"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-base font-semibold text-[var(--admin-text)]">
                      {item.title}
                    </h3>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        item.is_active ? 'admin-badge-success' : 'admin-badge-neutral'
                      }`}
                    >
                      {item.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--admin-text-secondary)] leading-relaxed whitespace-pre-line">
                    {item.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(item)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 ${
                      item.is_active ? 'admin-badge-neutral' : 'admin-badge-success'
                    }`}
                  >
                    {item.is_active ? 'Deactivate' : 'Activate'}
                  </button>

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
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Announcement Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px] overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="announcement-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) {
              closeForm()
            }
          }}
        >
          <div className="w-full max-w-xl admin-modal-panel overflow-hidden my-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--admin-border)]">
              <h2 id="announcement-modal-title">
                {editingId ? 'Edit Announcement' : 'Add Announcement'}
              </h2>
              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="p-1.5 rounded-lg text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-hover)] disabled:opacity-50"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {modalError && (
                <div role="alert" className="p-3 flex items-start gap-2 text-xs admin-alert-error">
                  <AlertCircle size={15} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{modalError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="ann-title"
                  className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5"
                >
                  Announcement Title *
                </label>
                <input
                  id="ann-title"
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g., UiPath Student Developer Champion Applications Open"
                  className="admin-input px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="ann-desc"
                  className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5"
                >
                  Description *
                </label>
                <textarea
                  id="ann-desc"
                  rows={4}
                  required
                  value={formData.description}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Details shown on the public website announcement banner..."
                  className="admin-input px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <input
                  id="ann-active"
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData((prev) => ({ ...prev, is_active: e.target.checked }))}
                  className="w-4 h-4 accent-[#F05A42] rounded cursor-pointer"
                />
                <label
                  htmlFor="ann-active"
                  className="text-sm text-[var(--admin-text)] cursor-pointer"
                >
                  Active (visible in the public Announcements section)
                </label>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="px-4 py-2 text-sm admin-btn-secondary disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm admin-btn-primary disabled:opacity-60"
                >
                  {saving && <Loader2 size={15} className="animate-spin" />}
                  <span>{editingId ? 'Save Changes' : 'Save Announcement'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
