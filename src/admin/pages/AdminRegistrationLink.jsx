import { useEffect, useState } from 'react'
import { ExternalLink, Loader2, AlertCircle, CheckCircle2, Save } from 'lucide-react'
import { getRegistrationLink, saveRegistrationLink } from '../../services/siteSettingsService'

export default function AdminRegistrationLink() {
  const [currentUrl, setCurrentUrl] = useState('')
  const [urlInput, setUrlInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true
    async function loadSetting() {
      setLoading(true)
      setError('')
      const { url, error: fetchError } = await getRegistrationLink()
      if (!active) return
      if (fetchError) {
        setError(fetchError.message || 'Failed to load registration link from site_settings.')
      } else {
        setCurrentUrl(url)
        setUrlInput(url)
      }
      setLoading(false)
    }
    loadSetting()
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
    const { url, error: saveError } = await saveRegistrationLink(trimmed)
    setSaving(false)

    if (saveError) {
      setError(saveError.message || 'Failed to save registration link.')
      return
    }

    setCurrentUrl(url)
    setUrlInput(url)
    setSuccess('Registration form URL saved to site_settings.')
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-white" style={{ fontFamily: 'var(--font-heading)' }}>
          Registration Link
        </h1>
        <p className="text-sm text-white/55 mt-1">
          Manage the club registration form URL stored in the Supabase <code className="text-white/80">site_settings</code> table.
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
            <span>Loading current registration URL...</span>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-5">
            <div className="p-3.5 rounded-lg bg-[#0A0A0A] border border-white/[0.07]">
              <p className="text-xs font-medium text-white/50 uppercase tracking-wider mb-1">
                Current Saved URL
              </p>
              {currentUrl ? (
                <a
                  href={currentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-[#F05A42] hover:underline break-all"
                >
                  <span>{currentUrl}</span>
                  <ExternalLink size={13} className="flex-shrink-0" aria-hidden="true" />
                </a>
              ) : (
                <p className="text-sm text-white/45 italic">
                  No registration URL configured yet.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="registration-url-input"
                className="block text-xs font-medium text-white/75 mb-1.5"
              >
                Registration Form URL
              </label>
              <input
                id="registration-url-input"
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://forms.gle/your-form-id"
                disabled={saving}
                className="w-full rounded-lg bg-[#0A0A0A] border border-white/[0.14] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#F05A42]"
              />
              <p className="text-xs text-white/45 mt-1.5">
                Leave blank and save if you want to clear the registration link.
              </p>
            </div>

            <div className="flex items-center justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F05A42] hover:bg-[#D84932] text-sm font-semibold text-white transition-colors disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Save size={15} aria-hidden="true" />
                )}
                <span>{saving ? 'Saving...' : 'Save URL'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
