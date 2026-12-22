import { createContext, use } from 'react'

export type Theme = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

export interface ThemeContextValue {
  /** What the user chose. */
  theme: Theme
  /** What is actually applied after resolving "system". */
  resolvedTheme: ResolvedTheme
  setTheme: (theme: Theme) => void
}

export const THEME_STORAGE_KEY = 'piv-theme'

export const ThemeContext = createContext<ThemeContextValue | null>(null)

/** Read the theme. Throws if used outside <ThemeProvider>, a programming error worth failing loudly on. */
export function useTheme(): ThemeContextValue {
  const ctx = use(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>')
  return ctx
}
