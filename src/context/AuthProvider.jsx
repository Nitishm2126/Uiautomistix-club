import { useEffect, useState, useMemo } from 'react'
import { getCurrentSession, onAuthStateChange, verifyAdminUser } from '../services/authService'
import { AuthContext } from './authContext'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [authorized, setAuthorized] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    async function syncUser(nextSession) {
      const nextUser = nextSession?.user ?? null
      if (!nextUser) {
        if (mounted) {
          setSession(null)
          setUser(null)
          setAuthorized(false)
          setLoading(false)
        }
        return
      }

      const isAdmin = await verifyAdminUser(nextUser)
      if (mounted) {
        setSession(nextSession)
        setUser(nextUser)
        setAuthorized(isAdmin)
        setLoading(false)
      }
    }

    async function initializeAuth() {
      try {
        const { data, error } = await getCurrentSession()
        if (error) throw error
        await syncUser(data?.session ?? null)
      } catch (error) {
        console.error('Error fetching session:', error.message)
        if (mounted) {
          setAuthorized(false)
          setLoading(false)
        }
      }
    }

    initializeAuth()

    const {
      data: { subscription },
    } = onAuthStateChange((_event, nextSession) => {
      syncUser(nextSession ?? null)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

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
