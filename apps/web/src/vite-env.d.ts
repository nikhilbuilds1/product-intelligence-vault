// Types for the values Vite injects at build time. Keep in sync with
// ALLOWED_ENV_VARS in src/lib/env-schema.ts and `define` in vite.config.ts.

interface ImportMetaEnv {
  readonly VITE_APP_MODE?: string
  readonly VITE_API_URL?: string
  readonly VITE_API_MOCKING?: string
}

/**
 * `true` in demo builds, `false` in personal builds (`true` in dev and tests,
 * where the mode defaults to demo). Replaced with a literal at build time.
 *
 * Guard every demo-only feature with it IN THE MODULE THAT CONTAINS the
 * demo-only code or strings: `if (__DEMO_BUILD__ && mode === 'demo')`. The
 * runtime `mode` check stays so tests can still render the personal UI.
 */
declare const __DEMO_BUILD__: boolean
