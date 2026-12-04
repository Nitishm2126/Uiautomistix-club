import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ExternalLink,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Save,
  Info,
  Link2,
} from 'lucide-react'
import { getRegistrationLink, saveRegistrationLink } from '../../services/siteSettingsService'

function formatUpdatedAt(value) {
  if (!value) return 'Never'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function AdminClubRegistrations() {
  const [currentUrl, setCurrentUrl] = useState('')
  const [updatedAt, setUpdatedAt] = useState(null)
  const [urlInput, setUrlInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      const { url, updatedAt: ts, error: fetchError } = await getRegistrationLink()
      if (!active) return
      if (fetchError) {
        setError(fetchError.message || 'Failed to load club registration configuration.')
      } else {
        setCurrentUrl(url || '')
        setUrlInput(url || '')
        setUpdatedAt(ts || null)
      }
      setLoading(false)
    }
    load()
    return () => {
      active = false
    }
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    const trimmed = urlInput.trim()
    if (trimmed) {
      try {
        const parsed = new URL(trimmed)
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          setError('URL must start with https:// or http://')
          return
        }
      } catch {
        setError('Please enter a valid URL (for example: https://forms.gle/...).')
        return
      }
    }

    setSaving(true)
    const { url, updatedAt: ts, error: saveError } = await saveRegistrationLink(trimmed)
    setSaving(false)

    if (saveError) {
      setError(saveError.message || 'Failed to update club registration settings.')
      return
    }

    setCurrentUrl(url)
    setUrlInput(url)
    setUpdatedAt(ts || new Date().toISOString())
    setSuccess(
      url
        ? 'Club membership registration link updated and live on the "How to Join" section.'
        : 'Club membership registration paused. Public "How to Join" shows unavailable notice.'
    )
  }

  const handlePauseRegistrations = async () => {
    setError('')
    setSuccess('')
    setSaving(true)
    const { updatedAt: ts, error: saveError } = await saveRegistrationLink('')
    setSaving(false)

    if (saveError) {
      setError(saveError.message || 'Failed to pause club registrations.')
      return
    }

    setCurrentUrl('')
    setUrlInput('')
    setUpdatedAt(ts || new Date().toISOString())
    setSuccess('Club membership registrations paused.')
  }

  const isOpen = Boolean(currentUrl.trim())

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white" style={{ fontFamily: 'var(--font-heading)' }}>
          Club Registrations
        </h1>
        <p className="text-sm text-white/55 mt-1">
          Manage general student club membership enrollment connected to the public &ldquo;How to
          Join&rdquo; section.
        </p>
      </div>

      {/* Status Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-[#121212] border border-white/[0.08] rounded-xl p-5 space-y-2">
          <span className="text-xs font-medium uppercase tracking-wider text-white/55">
            Membership Intake Status
          </span>
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${
                isOpen
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-white/[0.06] text-white/70 border-white/15'
              }`}
            >
              {loading ? 'Checking...' : isOpen ? 'Open (Active Link)' : 'Paused / Unavailable'}
            </span>
            {isOpen && (
              <a
                href={currentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F05A42] hover:underline"
              >
                <span>Open Form</span>
                <ExternalLink size={13} aria-hidden="true" />
              </a>
            )}
          </div>
          <p className="text-xs text-white/45">Last updated: {formatUpdatedAt(updatedAt)}</p>
        </div>

        <div className="bg-[#121212] border border-white/[0.08] rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="space-y-1">
            <span className="text-xs font-medium uppercase tracking-wider text-white/55">
              Quick Link Configuration
            </span>
            <p className="text-xs text-white/60 leading-relaxed">
              Changes sync immediately with the Join the Club CTA button and the Registration Link
              settings module.
            </p>
          </div>
          <Link
            to="/admin/registration-link"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F05A42] hover:underline w-fit"
          >
            <Link2 size={13} aria-hidden="true" />
            <span>Open Registration Link view</span>
          </Link>
        </div>
      </div>

      {/* Clear data-source notice (no fake member rows) */}
      <div className="p-4 rounded-xl bg-[#121212] border border-white/[0.08] flex items-start gap-3 text-xs text-white/70">
        <Info size={16} className="text-[#F05A42] flex-shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          General club membership applications are submitted through the configured external form
          URL stored in <code className="text-white/85">site_settings.registration_form_url</code>.
          No synthetic applicant records are generated here.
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

      {success && (
        <div
          role="status"
          className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-start gap-2.5 text-sm text-emerald-300"
        >
          <CheckCircle2 size={16} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{success}</span>
        </div>
      )}

      <div className="bg-[#121212] border border-white/[0.08] rounded-xl p-5 sm:p-6">
        {loading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-sm text-white/55">
            <Loader2 size={18} className="animate-spin text-[#F05A42]" />
            <span>Loading club registration configuration...</span>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label htmlFor="club-reg-url" className="block text-xs font-medium text-white/75 mb-1.5">
                Club Membership Form URL
              </label>
              <input
                id="club-reg-url"
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://forms.gle/..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0A0A0A] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#F05A42]"
              />
              <p className="text-xs text-white/45 mt-1.5">
                Leave empty or click Pause Registrations to temporarily disable the public &ldquo;Join
                the Club&rdquo; button.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F05A42] hover:bg-[#D84932] text-white text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Save size={15} aria-hidden="true" />
                )}
                <span>{saving ? 'Saving...' : 'Save Club Link'}</span>
              </button>

              {isOpen && (
                <button
                  type="button"
                  onClick={handlePauseRegistrations}
                  disabled={saving}
                  className="px-4 py-2.5 rounded-lg bg-white/[0.06] hover:bg-white/10 border border-white/15 text-white/80 text-sm font-medium transition-colors disabled:opacity-50"
                >
                  Pause Registrations
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
