import { useState } from 'react'
import { Navigate, useNavigate, Link } from 'react-router-dom'
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react'
import { signIn, signOut } from '../../services/authService'
import { useAuth } from '../../hooks/useAuth'
import { isAuthorizedAdmin } from '../../context/authContext'

export default function AdminLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const navigate = useNavigate()
  const { session, authorized, loading } = useAuth()

  if (!loading && session && authorized) {
    return <Navigate to="/admin" replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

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

      if (!isAuthorizedAdmin(data?.user)) {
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
    <div className="admin-shell min-h-[100dvh] bg-[#0A0A0A] text-white flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        {/* Branding */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-white p-1 flex items-center justify-center mb-3 border border-white/15">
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
          <h1 className="text-xl font-bold text-white" style={{ fontFamily: 'var(--font-heading)' }}>
            Sairam UiAutomistix Club
          </h1>
          <p className="text-sm text-white/55 mt-1">Admin Panel Login</p>
        </div>

        {/* Login Form */}
        <div className="bg-[#121212] border border-white/[0.09] rounded-xl p-5 sm:p-6">
          {session && !authorized && (
            <div className="mb-4 p-3 rounded-lg bg-[#F05A42]/10 border border-[#F05A42]/30 text-xs text-white/90 space-y-2">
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

          {error && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/25 flex items-start gap-2 text-xs text-red-300"
            >
              <AlertCircle size={15} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="admin-login-email"
                className="block text-xs font-medium text-white/75 mb-1.5"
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
                className="w-full rounded-lg bg-[#0A0A0A] border border-white/[0.14] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#F05A42] disabled:opacity-50"
              />
            </div>

            <div>
              <label
                htmlFor="admin-login-password"
                className="block text-xs font-medium text-white/75 mb-1.5"
              >
                Password
              </label>
              <input
                id="admin-login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                disabled={submitting}
                required
                className="w-full rounded-lg bg-[#0A0A0A] border border-white/[0.14] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#F05A42] disabled:opacity-50"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[42px] rounded-lg bg-[#F05A42] hover:bg-[#D84932] text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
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

          <div className="mt-5 pt-4 border-t border-white/[0.08] text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs text-white/55 hover:text-white transition-colors"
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
