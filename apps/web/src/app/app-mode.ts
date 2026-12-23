import { createContext, use } from 'react'
import type { AppMode } from '@/lib/env'

/**
 * Which environment the UI is running in, provided by <AppProviders mode>.
 * Today the value comes from the build-time env; from M4 the server's
 * `capabilities` become the authority, and only the provider changes, not its
 * consumers.
 *
 * No default value: a component rendered outside the provider fails loudly
 * instead of silently assuming a mode (which could make a personal-mode test
 * pass while actually rendering the demo UI).
 */
export const AppModeContext = createContext<AppMode | null>(null)

export function useAppMode(): AppMode {
  const mode = use(AppModeContext)
  if (mode === null) throw new Error('useAppMode must be used inside <AppProviders>')
  return mode
}
