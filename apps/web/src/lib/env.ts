import { parseEnv, type AppMode, type Env } from './env-schema'

export type { AppMode, Env } from './env-schema'

/**
 * The app's validated configuration.
 *
 * Each variable is read BY NAME. Vite replaces `import.meta.env.VITE_X` with
 * that one value at build time; passing the whole `import.meta.env` object
 * would embed every VITE_* variable in the bundle, including ones we never use.
 *
 * Development: parsed with the full rules and defaults (env-schema.ts).
 * Production: vite.config.ts already validated these exact values with the
 * strict rules, or the build failed. `import.meta.env.DEV` is the literal
 * `false` there, so the bundler deletes the development branch, and with it
 * the schema module, Zod and the localhost default.
 */
export const env: Env = import.meta.env.DEV
  ? parseEnv(
      {
        VITE_APP_MODE: import.meta.env.VITE_APP_MODE,
        VITE_API_URL: import.meta.env.VITE_API_URL,
        VITE_API_MOCKING: import.meta.env.VITE_API_MOCKING,
      },
      { production: false },
    )
  : fromBuild(import.meta.env.VITE_APP_MODE, import.meta.env.VITE_API_URL)

function fromBuild(appMode: string | undefined, apiUrl: string | undefined): Env {
  // Backstop only: unreachable unless the build-time validation was bypassed.
  if ((appMode !== 'demo' && appMode !== 'personal') || !apiUrl) {
    throw new Error('Invalid frontend configuration: rebuild with VITE_APP_MODE and VITE_API_URL')
  }
  const mode: AppMode = appMode
  return { appMode: mode, apiMocking: false, apiUrl: apiUrl.replace(/\/+$/, '') }
}
