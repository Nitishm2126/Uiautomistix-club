export const ADMIN_THEME_STORAGE_KEY = 'uiautomistix-admin-theme'

export function getInitialAdminTheme() {
  if (typeof window === 'undefined') return 'dark'
  try {
    const saved = window.localStorage.getItem(ADMIN_THEME_STORAGE_KEY)
    return saved === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export function applyAdminTheme(theme) {
  const normalized = theme === 'light' ? 'light' : 'dark'
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.adminTheme = normalized
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ADMIN_THEME_STORAGE_KEY, normalized)
    } catch {
      // Ignore storage quota / private mode errors cleanly
    }
  }
  return normalized
}
