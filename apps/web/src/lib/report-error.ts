import { isRouteErrorResponse } from 'react-router'

/**
 * The one place the app logs errors.
 *
 * Development: the full error, for debugging.
 * Production: only its kind ("TypeError", "HTTP 500"). Messages, stack traces
 * and response bodies can contain URLs (signed links, ids), document text or
 * tokens, which must never be logged (CLAUDE.md). There is no error-reporting
 * service (₹0 budget), so the browser console is the only sink.
 *
 * React and React Router both log caught errors with `console.error(error)` by
 * default, even in production; main.tsx routes them here instead.
 */
export function reportError(label: string, error: unknown): void {
  if (import.meta.env.DEV) {
    console.error(`[${label}]`, error)
    return
  }
  console.error(`[${label}]`, describeError(error))
}

export function describeError(error: unknown): string {
  if (isRouteErrorResponse(error)) return `HTTP ${String(error.status)}`
  if (error instanceof Error) return error.name
  return typeof error
}
