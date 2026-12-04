import { createContext } from 'react'

export const AuthContext = createContext({
  session: null,
  user: null,
  loading: true,
  authorized: false,
})

/**
 * Checks whether the signed-in Supabase user is permitted to access the admin dashboard.
 * - If VITE_ADMIN_EMAIL (or comma-separated list) is configured, the user's email must match.
 * - If app_metadata.role is explicitly set to a non-admin role, access is denied.
 * - Otherwise any authenticated Supabase account is authorized per project RLS setup.
 */
export function isAuthorizedAdmin(user) {
  if (!user) return false

  const configuredAdmins = import.meta.env.VITE_ADMIN_EMAIL
  if (configuredAdmins && configuredAdmins.trim() !== '') {
    const allowed = configuredAdmins
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
    const userEmail = (user.email || '').trim().toLowerCase()
    if (!allowed.includes(userEmail)) {
      return false
    }
  }

  const role = user.app_metadata?.role
  if (role && role !== 'admin') {
    return false
  }

  return true
}
