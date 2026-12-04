import { useEffect, useState, useMemo } from 'react'
import { getCurrentSession, onAuthStateChange } from '../services/authService'
import { AuthContext, isAuthorizedAdmin } from './authContext'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    async function initializeAuth() {
      try {
        const { data, error } = await getCurrentSession()
        if (error) throw error

        if (mounted) {
          setSession(data?.session ?? null)
          setUser(data?.session?.user ?? null)
        }
      } catch (error) {
        console.error('Error fetching session:', error.message)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    initializeAuth()

    const {
      data: { subscription },
    } = onAuthStateChange((_event, nextSession) => {
      if (mounted) {
        setSession(nextSession ?? null)
        setUser(nextSession?.user ?? null)
        setLoading(false)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const authorized = isAuthorizedAdmin(user)

  const value = useMemo(
    () => ({
      session,
      user,
      loading,
      authorized,
    }),
    [session, user, loading, authorized]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
