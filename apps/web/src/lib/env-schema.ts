import { z } from 'zod'

/*
 * Frontend configuration rules, shared by two callers:
 *  - vite.config.ts validates them at BUILD time, so a missing or wrong value
 *    fails the build instead of shipping a broken or wrongly configured app;
 *  - src/lib/env.ts parses them again at runtime as a backstop.
 *
 * This file must stay free of `import.meta.env` and DOM APIs so that the Vite
 * config (running in Node) can import it.
 *
 * Every VITE_* value is embedded in the public JavaScript bundle. That is why
 * only the names below are allowed, and why anything that looks like a secret is
 * rejected even if it is listed here.
 */
export const ALLOWED_ENV_VARS = ['VITE_APP_MODE', 'VITE_API_URL', 'VITE_API_MOCKING'] as const

const SECRET_LIKE_NAME = /KEY|SECRET|TOKEN|PASSWORD/i
const LOCAL_HOSTNAME = /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[::1\])$/i
const APP_MODES = ['demo', 'personal'] as const

export type AppMode = (typeof APP_MODES)[number]

export interface Env {
  appMode: AppMode
  /** Serve API responses from MSW in the browser (development only). */
  apiMocking: boolean
  apiUrl: string
}

// Schemas are built inside a function (not at module level) so this module has
// no top-level side effects: production bundles never call parseEnv (see
// env.ts), and the bundler can then drop this module, and Zod, entirely.
function schemaFor(production: boolean) {
  const mocking = z.enum(['msw', 'off']).optional()

  if (!production) {
    // Development: convenient defaults, so `npm run dev` works with no setup.
    return z.object({
      VITE_APP_MODE: z.enum(APP_MODES).default('demo'),
      VITE_API_URL: z.url().default('http://localhost:8080'),
      VITE_API_MOCKING: mocking,
    })
  }

  // Production: no defaults. A forgotten variable must fail, never silently fall
  // back to "demo" (which would show the AI Sandbox in the personal app).
  return z.object({
    VITE_APP_MODE: z.enum(APP_MODES, {
      error: (issue) =>
        issue.input === undefined
          ? 'is required in production builds (demo or personal)'
          : 'must be "demo" or "personal"',
    }),
    VITE_API_URL: z
      .url({
        protocol: /^https$/,
        error: (issue) =>
          issue.input === undefined
            ? 'is required in production builds'
            : 'must be an https:// URL in production builds',
      })
      // Zod still runs refinements after a failed format check, so only inspect
      // URLs that actually parse (malformed ones are already reported above).
      .refine((value) => !URL.canParse(value) || !LOCAL_HOSTNAME.test(new URL(value).hostname), {
        error: 'must not point at localhost in production builds',
      }),
    VITE_API_MOCKING: mocking,
  })
}

/** Reject unknown VITE_* names and anything that looks like a secret. */
function checkNames(names: string[]): string[] {
  const problems: string[] = []
  const allowed: readonly string[] = ALLOWED_ENV_VARS
  for (const name of names.filter((n) => n.startsWith('VITE_'))) {
    if (SECRET_LIKE_NAME.test(name)) {
      problems.push(
        `${name}: looks like a secret. VITE_* values are public (bundled into the app); keep secrets in the backend.`,
      )
    } else if (!allowed.includes(name)) {
      problems.push(
        `${name}: unknown variable. Add it to ALLOWED_ENV_VARS in src/lib/env-schema.ts if it is intended (and public).`,
      )
    }
  }
  return problems
}

/**
 * Validate raw configuration. `production` selects the strict rules.
 * Throws one error listing every problem, so a deploy log shows them all at once.
 */
export function parseEnv(
  raw: Record<string, string | undefined>,
  { production }: { production: boolean },
): Env {
  // An empty value (e.g. `VITE_API_URL=` copied from .env.example) means "not set".
  const values = Object.fromEntries(
    Object.entries(raw).filter(([, value]) => value !== undefined && value !== ''),
  )

  const problems = checkNames(Object.keys(raw))
  const result = schemaFor(production).safeParse(values)
  if (!result.success) {
    for (const issue of result.error.issues) {
      problems.push(`${issue.path.join('.')}: ${issue.message}`)
    }
  }
  if (problems.length > 0 || !result.success) {
    const kind = production ? 'production' : 'development'
    throw new Error(
      `Invalid frontend configuration (${kind}):\n${problems.map((p) => `  - ${p}`).join('\n')}`,
    )
  }

  const { VITE_APP_MODE, VITE_API_URL, VITE_API_MOCKING } = result.data
  return {
    appMode: VITE_APP_MODE,
    // Mocks are on by default in development and can never be on in production.
    apiMocking: !production && (VITE_API_MOCKING ?? 'msw') === 'msw',
    apiUrl: VITE_API_URL.replace(/\/+$/, ''),
  }
}
