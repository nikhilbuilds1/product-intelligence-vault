import { z } from 'zod'

/**
 * Runtime-validated frontend configuration.
 *
 * `import.meta.env` is typed by Vite as loose strings, and a typo in a Cloudflare
 * env var would otherwise fail silently. Parsing it once with Zod gives a typed
 * object and a clear error at startup. Every VITE_* value is PUBLIC (bundled into
 * JS), so this module must never hold secrets.
 */
const envSchema = z.object({
  VITE_APP_MODE: z.enum(['demo', 'personal']).default('demo'),
  VITE_API_MOCKING: z.enum(['msw', 'off']).optional(),
  VITE_API_URL: z.url().default('http://localhost:8080'),
  DEV: z.boolean().default(false),
})

export type AppMode = 'demo' | 'personal'

export interface Env {
  appMode: AppMode
  /** Serve API responses from MSW in the browser (development only). */
  apiMocking: boolean
  apiUrl: string
}

export function parseEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw)
  if (!result.success) {
    throw new Error(`Invalid frontend configuration:\n${z.prettifyError(result.error)}`)
  }
  const { VITE_APP_MODE, VITE_API_MOCKING, VITE_API_URL, DEV } = result.data
  return {
    appMode: VITE_APP_MODE,
    // Default: mocks on in development, always off in production builds.
    apiMocking: DEV && (VITE_API_MOCKING ?? 'msw') === 'msw',
    apiUrl: VITE_API_URL.replace(/\/+$/, ''),
  }
}

export const env: Env = parseEnv(import.meta.env)
