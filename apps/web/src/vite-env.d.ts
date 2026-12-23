// Types for the values Vite injects at build time. Keep in sync with
// ALLOWED_ENV_VARS in src/lib/env-schema.ts.

interface ImportMetaEnv {
  readonly VITE_APP_MODE?: string
  readonly VITE_API_URL?: string
  readonly VITE_API_MOCKING?: string
}
