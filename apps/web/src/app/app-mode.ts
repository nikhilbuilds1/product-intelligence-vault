import { createContext, use } from 'react'
import { env, type AppMode } from '@/lib/env'

/**
 * Which environment the UI is running in. Today this comes from the build-time
 * env; from M4 the server's `capabilities` become the authority, and only the
 * provider changes, not its consumers.
 */
export const AppModeContext = createContext<AppMode>(env.appMode)

export function useAppMode(): AppMode {
  return use(AppModeContext)
}
