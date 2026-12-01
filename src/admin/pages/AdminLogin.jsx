import { useState } from 'react'
import { useNavigate, Navigate, Link } from 'react-router-dom'
import { Cpu, Lock, Mail, Loader2, AlertCircle, ArrowLeft } from 'lucide-react'
import { signIn } from '../../services/authService'
import { useAuth } from '../components/AuthProvider'

export default function AdminLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const navigate = useNavigate()
  const { session } = useAuth()

  if (session) {
    return <Navigate to="/admin" replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      const { data, error: authError } = await signIn(email, password)
      if (authError) {
        throw new Error(authError.message || 'Invalid email or password')
      }
      if (data?.session) {
        navigate('/admin', { replace: true })
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#0A0A0A] px-4 py-8 relative overflow-hidden">
      <div className="w-full max-w-[400px] relative z-10">
        {/* Logo Header */}
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-white p-1 flex items-center justify-center mb-3.5 border border-white/20">
            <img
              src="/assets/logo/logo.png"
              alt="Sairam UiAutomistix Logo"
              className="w-full h-full object-contain"
              onError={(e) => {
                if (!e.currentTarget.dataset.fallbackTried) {
                  e.currentTarget.dataset.fallbackTried = 'true'
                  e.currentTarget.src = '/assets/logo/logo.jpg'
                } else {
                  e.currentTarget.style.display = 'none'
                  if (e.currentTarget.nextElementSibling) {
                    e.currentTarget.nextElementSibling.style.display = 'flex'
                  }
                }
              }}
            />
            <span className="hidden items-center justify-center text-white bg-[#F64124] w-full h-full rounded-lg">
              <Cpu size={24} />
            </span>
          </div>
          <h1
            className="text-2xl font-bold text-white mb-1 tracking-tight"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            Admin Portal
          </h1>
          <p className="text-white/60 text-sm">
            Sign in to manage Sairam UiAutomistix Club content
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-[#131313] border border-white/[0.09] rounded-2xl p-5 sm:p-7 shadow-xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 flex items-start gap-2.5" role="alert">
                <AlertCircle size={16} className="text-red-400 mt-0.5 flex-shrink-0" aria-hidden="true" />
                <p className="text-red-300 text-xs font-medium leading-relaxed">
                  {error}
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="admin-email"
                className="block text-[11px] font-semibold text-white/60 uppercase tracking-wider"
              >
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                  <Mail size={16} aria-hidden="true" />
                </div>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-black/40 border border-white/[0.12] rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#F64124] transition-colors"
                  placeholder="admin@sairam.edu.in"
                  required
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="block text-[11px] font-semibold text-white/60 uppercase tracking-wider"
              >
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                  <Lock size={16} aria-hidden="true" />
                </div>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-black/40 border border-white/[0.12] rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#F64124] transition-colors"
                  placeholder="••••••••"
                  required
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[44px] bg-[#F64124] hover:bg-[#D43010] active:scale-[0.98] text-white font-semibold rounded-xl py-2.5 text-sm transition-colors flex items-center justify-center gap-2 mt-2 disabled:opacity-60 disabled:cursor-not-allowed focus-ring"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                  <span>Authenticating...</span>
                </>
              ) : (
                'Sign In to Dashboard'
              )}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-white/[0.08] text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs text-white/60 hover:text-white transition-colors font-medium focus-ring rounded px-2 py-1"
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
