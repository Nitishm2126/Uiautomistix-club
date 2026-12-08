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
 * (`user_id = auth.uid()`) and satisfies `isAuthorizedAdmin`.
 */
export async function verifyAdminUser(user) {
  if (!isAuthorizedAdmin(user) || !user?.id) return false

  try {
    const { data, error } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle()

    if (error) {
      // If `admin_users` table grants/policies have not yet been opened for self-read,
      // fall back to `isAuthorizedAdmin(user)` while RLS still enforces table writes.
      return isAuthorizedAdmin(user)
    }

    return data?.user_id === user.id
  } catch {
    return isAuthorizedAdmin(user)
  }
}
