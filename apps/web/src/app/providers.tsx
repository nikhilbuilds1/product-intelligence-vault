import type { ReactNode } from 'react'
import { AppModeContext } from '@/app/app-mode'
import { ThemeProvider } from '@/app/theme/ThemeProvider'
import type { AppMode } from '@/lib/env'

interface AppProvidersProps {
  mode: AppMode
  children: ReactNode
}

/**
 * Composition root for app-wide context. Tests render through the same
 * providers, so components behave identically in tests and in the browser.
 * (TanStack Query's QueryClientProvider joins here in M6.)
 */
export function AppProviders({ mode, children }: AppProvidersProps) {
  return (
    <AppModeContext value={mode}>
      <ThemeProvider>{children}</ThemeProvider>
    </AppModeContext>
  )
}
