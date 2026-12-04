import { useEffect, useState } from 'react'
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
  event_date: '',
  poster_url: '',
  registration_url: '',
  is_active: false,
}

export default function AdminAnnouncements() {
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [formOpen, setFormOpen] = useState(false)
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

  const openCreateForm = () => {
    setEditingId(null)
    setFormData(EMPTY_FORM)
    setError('')
    setSuccess('')
    setFormOpen(true)
  }

  const openEditForm = (item) => {
    setEditingId(item.id)
    setFormData({
      title: item.title || '',
      description: item.description || '',
      event_date: item.event_date || '',
      poster_url: item.poster_url || '',
      registration_url: item.registration_url || '',
      is_active: Boolean(item.is_active),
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

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    const title = formData.title.trim()
    const description = formData.description.trim()
    if (!title) {
      setError('Announcement Title is required.')
      return
    }
    if (!description) {
      setError('Announcement Description is required.')
      return
    }

    const payload = {
      title,
      description,
      event_date: formData.event_date || null,
      poster_url: formData.poster_url.trim() || null,
      registration_url: formData.registration_url.trim() || null,
      is_active: Boolean(formData.is_active),
    }

    setSaving(true)
    if (editingId) {
      const { error: updateError } = await updateAnnouncement(editingId, payload)
      if (updateError) {
        setError(updateError.message || 'Failed to update announcement.')
        setSaving(false)
        return
      }
      setSuccess('Announcement updated successfully.')
    } else {
      const { error: createError } = await createAnnouncement(payload)
      if (createError) {
        setError(createError.message || 'Failed to create announcement.')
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
          <h1 className="text-2xl font-bold text-white" style={{ fontFamily: 'var(--font-heading)' }}>
            Announcements
          </h1>
          <p className="text-sm text-white/55 mt-1">
            Create, edit, activate, or deactivate club announcements.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#F05A42] hover:bg-[#D84932] text-white text-sm font-semibold transition-colors self-start sm:self-auto"
        >
          <Plus size={16} aria-hidden="true" />
          <span>Add Announcement</span>
        </button>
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

      {success && (
        <div
          role="status"
          className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-start gap-2.5 text-sm text-emerald-300"
        >
          <CheckCircle2 size={16} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{success}</span>
        </div>
      )}

      {formOpen && (
        <div className="bg-[#121212] border border-white/[0.1] rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-white/[0.08]">
            <h2 className="text-base font-semibold text-white">
              {editingId ? 'Edit Announcement' : 'Add New Announcement'}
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

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ann-title" className="block text-xs font-medium text-white/75 mb-1.5">
                  Title <span className="text-[#F05A42]">*</span>
                </label>
                <input
                  id="ann-title"
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Ctrl + AI 2.0 Hackathon"
                  required
                  disabled={saving}
                  className="w-full rounded-lg bg-[#0A0A0A] border border-white/[0.14] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#F05A42]"
                />
              </div>

              <div>
                <label htmlFor="ann-date" className="block text-xs font-medium text-white/75 mb-1.5">
                  Event Date
                </label>
                <input
                  id="ann-date"
                  type="date"
                  value={formData.event_date}
                  onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                  disabled={saving}
                  className="w-full rounded-lg bg-[#0A0A0A] border border-white/[0.14] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#F05A42]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ann-description" className="block text-xs font-medium text-white/75 mb-1.5">
                Description <span className="text-[#F05A42]">*</span>
              </label>
              <textarea
                id="ann-description"
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Announcement details shown to visitors"
                required
                disabled={saving}
                className="w-full rounded-lg bg-[#0A0A0A] border border-white/[0.14] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#F05A42]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ann-poster" className="block text-xs font-medium text-white/75 mb-1.5">
                  Poster Image URL
                </label>
                <input
                  id="ann-poster"
                  type="url"
                  value={formData.poster_url}
                  onChange={(e) => setFormData({ ...formData, poster_url: e.target.value })}
                  placeholder="https://..."
                  disabled={saving}
                  className="w-full rounded-lg bg-[#0A0A0A] border border-white/[0.14] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#F05A42]"
                />
              </div>

              <div>
                <label htmlFor="ann-reg" className="block text-xs font-medium text-white/75 mb-1.5">
                  Registration URL
                </label>
                <input
                  id="ann-reg"
                  type="url"
                  value={formData.registration_url}
                  onChange={(e) => setFormData({ ...formData, registration_url: e.target.value })}
                  placeholder="https://forms.gle/..."
                  disabled={saving}
                  className="w-full rounded-lg bg-[#0A0A0A] border border-white/[0.14] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#F05A42]"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2.5 text-sm text-white/85 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                disabled={saving}
                className="w-4 h-4 accent-[#F05A42]"
              />
              <span>Active announcement</span>
            </label>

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
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[#F05A42] hover:bg-[#D84932] text-sm font-semibold text-white inline-flex items-center gap-2 disabled:opacity-60"
              >
                {saving && <Loader2 size={14} className="animate-spin" />}
                <span>{editingId ? 'Save Changes' : 'Create Announcement'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-[#121212] border border-white/[0.08] rounded-xl overflow-hidden">
        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-white/55">
            <Loader2 size={18} className="animate-spin text-[#F05A42]" />
            <span>Loading announcements...</span>
          </div>
        ) : announcements.length === 0 ? (
          <div className="py-12 px-4 text-center text-sm text-white/50">
            No announcements found in the database. Click &ldquo;Add Announcement&rdquo; to create one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] bg-white/[0.02] text-xs uppercase tracking-wider text-white/50">
                  <th className="px-4 py-3 font-semibold">Announcement</th>
                  <th className="px-4 py-3 font-semibold">Event Date</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {announcements.map((item) => (
                  <tr key={item.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3.5 min-w-[220px]">
                      <p className="font-semibold text-white">{item.title}</p>
                      {item.description && (
                        <p className="text-xs text-white/50 line-clamp-1 mt-0.5">
                          {item.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-white/70 whitespace-nowrap tabular-nums">
                      {item.event_date || '—'}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          item.is_active
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-white/[0.06] text-white/65 border border-white/10'
                        }`}
                      >
                        {item.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(item)}
                          className="px-2.5 py-1 rounded-md border border-white/12 text-xs font-medium text-white/80 hover:border-[#F05A42] hover:text-[#F05A42] transition-colors"
                        >
                          {item.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          aria-label={`Edit ${item.title}`}
                          className="p-1.5 rounded-md border border-white/12 text-white/75 hover:text-white hover:bg-white/[0.06]"
                        >
                          <Pencil size={14} />
                        </button>
                        {confirmDeleteId === item.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDelete(item.id)}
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
                            onClick={() => setConfirmDeleteId(item.id)}
                            aria-label={`Delete ${item.title}`}
                            className="p-1.5 rounded-md border border-white/12 text-white/75 hover:text-red-400 hover:border-red-500/40"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
