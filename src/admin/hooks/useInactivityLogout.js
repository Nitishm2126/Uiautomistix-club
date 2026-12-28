import { useCallback, useEffect, useRef, useState } from 'react'

// Production inactivity policy: 30 minutes total, 60-second warning at 29 minutes.
export const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000
export const WARNING_DURATION_MS = 60 * 1000

export const INACTIVITY_STORAGE_KEY = 'uiautomistix-admin-last-activity'
export const LOGOUT_BROADCAST_KEY = 'uiautomistix-admin-logout-broadcast'
export const LOGOUT_REASON_KEY = 'uiautomistix-admin-logout-reason'

const ACTIVITY_EVENTS = [
  'mousemove',
  'mousedown',
  'keydown',
  'scroll',
  'touchstart',
  'pointerdown',
  'click',
]

function readStoredActivity() {
  try {
    const raw = localStorage.getItem(INACTIVITY_STORAGE_KEY)
    const parsed = Number(raw)
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
  } catch {
    return 0
  }
}

function writeStoredActivity(ts) {
  try {
    localStorage.setItem(INACTIVITY_STORAGE_KEY, String(ts))
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function broadcastLogout(reason = 'manual') {
  try {
    if (reason === 'inactivity') {
      localStorage.setItem(LOGOUT_REASON_KEY, 'inactivity')
    } else {
      localStorage.removeItem(LOGOUT_REASON_KEY)
    }
    localStorage.setItem(
      LOGOUT_BROADCAST_KEY,
      JSON.stringify({ reason, ts: Date.now() })
    )
  } catch {
    // Ignore storage errors
  }
}

/**
 * Tracks meaningful user activity across all open admin tabs.
 * Shows a 60-second warning modal at 29 minutes of inactivity and
 * triggers automatic Supabase sign-out at 30 minutes.
 */
export function useInactivityLogout({ enabled = true, onLogout }) {
  const [warningOpen, setWarningOpen] = useState(false)
  const [secondsRemaining, setSecondsRemaining] = useState(
    Math.ceil(WARNING_DURATION_MS / 1000)
  )

  const lastActivityRef = useRef(0)
  const warningOpenRef = useRef(false)
  const loggedOutRef = useRef(false)
  const onLogoutRef = useRef(onLogout)

  useEffect(() => {
    onLogoutRef.current = onLogout
  }, [onLogout])

  useEffect(() => {
    warningOpenRef.current = warningOpen
  }, [warningOpen])

  const triggerLogout = useCallback((reason) => {
    if (loggedOutRef.current) return
    loggedOutRef.current = true
    setWarningOpen(false)
    onLogoutRef.current?.(reason)
  }, [])

  const stayLoggedIn = useCallback(() => {
    const now = Date.now()
    lastActivityRef.current = now
    loggedOutRef.current = false
    warningOpenRef.current = false
    writeStoredActivity(now)
    setWarningOpen(false)
    setSecondsRemaining(Math.ceil(WARNING_DURATION_MS / 1000))
  }, [])

  const logoutNow = useCallback(() => {
    broadcastLogout('manual')
    triggerLogout('manual')
  }, [triggerLogout])

  useEffect(() => {
    if (!enabled) return undefined

    const initialNow = Date.now()
    lastActivityRef.current = initialNow
    loggedOutRef.current = false
    writeStoredActivity(initialNow)

    let lastRecordedEvent = initialNow

    const handleUserActivity = () => {
      // Once the 60s warning modal is visible, require explicit "Stay Logged In"
      if (warningOpenRef.current || loggedOutRef.current) return
      const now = Date.now()
      // Throttle writes to once per second so mousemove/scroll stay lightweight
      if (now - lastRecordedEvent < 1000) return
      lastRecordedEvent = now
      lastActivityRef.current = now
      writeStoredActivity(now)
    }

    ACTIVITY_EVENTS.forEach((evt) => {
      window.addEventListener(evt, handleUserActivity, { passive: true })
    })

    const handleStorage = (e) => {
      if (e.key === INACTIVITY_STORAGE_KEY && e.newValue) {
        const ts = Number(e.newValue)
        if (Number.isFinite(ts) && ts > lastActivityRef.current) {
          lastActivityRef.current = ts
          const elapsed = Date.now() - ts
          if (elapsed < INACTIVITY_TIMEOUT_MS - WARNING_DURATION_MS && warningOpenRef.current) {
            warningOpenRef.current = false
            setWarningOpen(false)
          }
        }
      } else if (e.key === LOGOUT_BROADCAST_KEY && e.newValue) {
        try {
          const payload = JSON.parse(e.newValue)
          triggerLogout(payload?.reason || 'inactivity')
        } catch {
          triggerLogout('inactivity')
        }
      }
    }

    window.addEventListener('storage', handleStorage)

    const intervalId = window.setInterval(() => {
      if (loggedOutRef.current) return
      const latest = Math.max(lastActivityRef.current, readStoredActivity())
      lastActivityRef.current = latest
      const elapsed = Date.now() - latest

      if (elapsed >= INACTIVITY_TIMEOUT_MS) {
        broadcastLogout('inactivity')
        triggerLogout('inactivity')
        return
      }

      if (elapsed >= INACTIVITY_TIMEOUT_MS - WARNING_DURATION_MS) {
        const remaining = Math.max(1, Math.ceil((INACTIVITY_TIMEOUT_MS - elapsed) / 1000))
        setWarningOpen(true)
        setSecondsRemaining(remaining)
      } else if (warningOpenRef.current) {
        setWarningOpen(false)
      }
    }, 1000)

    return () => {
      ACTIVITY_EVENTS.forEach((evt) => {
        window.removeEventListener(evt, handleUserActivity)
      })
      window.removeEventListener('storage', handleStorage)
      window.clearInterval(intervalId)
    }
  }, [enabled, triggerLogout])

  return {
    warningOpen,
    secondsRemaining,
    stayLoggedIn,
    logoutNow,
  }
}
