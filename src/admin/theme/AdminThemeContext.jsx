import { useCallback, useEffect, useMemo, useState } from 'react'
import { applyAdminTheme, getInitialAdminTheme } from './adminTheme'
import { AdminThemeContext } from './useAdminTheme'

export function AdminThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => getInitialAdminTheme())

  useEffect(() => {
    applyAdminTheme(theme)
  }, [theme])

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'uiautomistix-admin-theme' && (e.newValue === 'light' || e.newValue === 'dark')) {
        setThemeState(e.newValue)
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const setTheme = useCallback((next) => {
    setThemeState(next === 'light' ? 'light' : 'dark')
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'))
  }, [])

  const value = useMemo(
    () => ({
      theme,
      isLight: theme === 'light',
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme]
  )

  return <AdminThemeContext.Provider value={value}>{children}</AdminThemeContext.Provider>
}
