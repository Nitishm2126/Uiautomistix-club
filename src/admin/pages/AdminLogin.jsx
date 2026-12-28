import { useState } from 'react'
import { Navigate, useNavigate, useSearchParams, Link } from 'react-router-dom'
import { AlertCircle, ArrowLeft, Clock, Loader2, Sun, Moon, Eye, EyeOff } from 'lucide-react'
import { signIn, signOut, verifyAdminUser } from '../../services/authService'
import { useAuth } from '../../hooks/useAuth'
import { useAdminTheme } from '../theme/useAdminTheme'
import { LOGOUT_REASON_KEY } from '../hooks/useInactivityLogout'

export default function AdminLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { session, authorized, loading } = useAuth()
  const { isLight, toggleTheme } = useAdminTheme()

  const [inactivityExpired, setInactivityExpired] = useState(() => {
    if (searchParams.get('reason') === 'inactivity') return true
    try {
      return localStorage.getItem(LOGOUT_REASON_KEY) === 'inactivity'
    } catch {
      return false
    }
  })

  if (!loading && session && authorized) {
    return <Navigate to="/admin" replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setInactivityExpired(false)
    try {
      localStorage.removeItem(LOGOUT_REASON_KEY)
    } catch {
      // Ignore storage errors
    }

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }
    if (!password) {
      setError('Please enter your password.')
      return
    }

    setSubmitting(true)
    try {
      const { data, error: authError } = await signIn(trimmedEmail, password)
      if (authError) {
        setError(authError.message || 'Invalid email or password.')
        return
      }

      const isAdmin = await verifyAdminUser(data?.user)
      if (!isAdmin) {
        await signOut()
        setError('This account is not authorized to access the admin dashboard.')
        return
      }

      if (data?.session) {
        navigate('/admin', { replace: true })
      }
    } catch (err) {
      setError(err?.message || 'Unable to sign in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="admin-shell min-h-[100dvh] flex items-center justify-center px-4 py-10 relative">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={`Switch to ${isLight ? 'dark' : 'light'} theme`}
        className="absolute top-4 right-4 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium admin-btn-secondary"
      >
        {isLight ? (
          <Sun size={14} className="text-[#F05A42]" aria-hidden="true" />
        ) : (
          <Moon size={14} className="text-[#F05A42]" aria-hidden="true" />
        )}
        <span>{isLight ? 'Light' : 'Dark'}</span>
      </button>

      <div className="w-full max-w-sm">
        {/* Branding */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-white p-1.5 flex items-center justify-center mb-3 border border-[var(--admin-border-strong)] shadow-xs">
            <img
              src="/assets/logo/logo.png"
              alt="Sairam UiAutomistix Club Logo"
              className="w-full h-full object-contain"
              onError={(e) => {
                if (!e.currentTarget.dataset.fallbackTried) {
                  e.currentTarget.dataset.fallbackTried = 'true'
                  e.currentTarget.src = '/assets/logo/logo.jpg'
                }
              }}
            />
          </div>
          <h1 className="text-xl font-bold text-[var(--admin-text)]">
            Sairam UiAutomistix Club
          </h1>
          <p className="text-sm text-[var(--admin-text-secondary)] mt-1">Admin Panel Login</p>
        </div>

        {/* Login Form */}
        <div className="admin-card p-5 sm:p-6">
          {session && !authorized && (
            <div className="mb-4 p-3 rounded-lg bg-[var(--admin-accent-soft)] border border-[var(--admin-accent-border)] text-xs text-[var(--admin-text)] space-y-2">
              <p>Signed in account is not authorized for admin access.</p>
              <button
                type="button"
                onClick={() => signOut()}
                className="text-[#F05A42] font-semibold underline"
              >
                Sign out
              </button>
            </div>
          )}

          {inactivityExpired && !error && (
            <div
              role="status"
              className="mb-4 p-3 flex items-start gap-2 text-xs rounded-[0.625rem]"
              style={{
                backgroundColor: 'var(--admin-warning-bg)',
                border: '1px solid var(--admin-warning-border)',
                color: 'var(--admin-warning-text)',
              }}
            >
              <Clock size={15} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
              <span>Your session expired due to inactivity. Please log in again.</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 p-3 flex items-start gap-2 text-xs admin-alert-error"
            >
              <AlertCircle size={15} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="admin-login-email"
                className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5"
              >
                Email
              </label>
              <input
                id="admin-login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@sairam.edu.in"
                disabled={submitting}
                required
                className="admin-input px-3.5 py-2.5 text-sm disabled:opacity-50"
              />
            </div>

            <div>
              <label
                htmlFor="admin-login-password"
                className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  disabled={submitting}
                  required
                  className="admin-input w-full px-3.5 py-2.5 pr-10 text-sm disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={submitting}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className={`absolute inset-y-0 right-0 flex items-center justify-center w-10 rounded-r-lg transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:text-[#F05A42] ${
                    showPassword
                      ? 'text-[#F05A42]'
                      : 'text-[var(--admin-text-muted)] hover:text-[#F05A42]'
                  }`}
                >
                  {showPassword ? (
                    <EyeOff size={16} strokeWidth={1.9} aria-hidden="true" />
                  ) : (
                    <Eye size={16} strokeWidth={1.9} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[42px] text-sm admin-btn-primary disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Login</span>
              )}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[var(--admin-divider)] text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] transition-colors duration-150"
            >
              <ArrowLeft size={13} aria-hidden="true" />
              <span>Back to Public Website</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
