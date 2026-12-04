import { supabase } from '../lib/supabase'
import { isAuthorizedAdmin } from '../context/authContext'

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  return { data, error }
}

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  return { error }
}

export async function getCurrentSession() {
  const { data, error } = await supabase.auth.getSession()
  return { data, error }
}

export function onAuthStateChange(callback) {
  return supabase.auth.onAuthStateChange(callback)
}

/**
 * Verifies whether the authenticated user exists in `public.admin_users`
 * (when readable by the authenticated role) and satisfies `isAuthorizedAdmin`.
 */
export async function verifyAdminUser(user) {
  if (!isAuthorizedAdmin(user)) return false

  try {
    const { data, error } = await supabase
      .from('admin_users')
      .select('*')
      .limit(20)

    if (error) {
      // If `admin_users` is locked down strictly for internal RLS helpers,
      // fall back to `isAuthorizedAdmin(user)`.
      return isAuthorizedAdmin(user)
    }

    const rows = data || []
    if (rows.length === 0) return false

    const userEmail = (user.email || '').trim().toLowerCase()
    return rows.some(
      (row) =>
        row.id === user.id ||
        row.user_id === user.id ||
        row.auth_user_id === user.id ||
        (row.email && row.email.trim().toLowerCase() === userEmail)
    )
  } catch {
    return isAuthorizedAdmin(user)
  }
}
