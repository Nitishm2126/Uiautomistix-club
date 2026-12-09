import { createContext, useContext } from 'react'

export const AdminThemeContext = createContext({
  theme: 'dark',
  isLight: false,
  toggleTheme: () => {},
  setTheme: () => {},
})

export function useAdminTheme() {
  return useContext(AdminThemeContext)
}
