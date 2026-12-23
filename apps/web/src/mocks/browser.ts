import { setupWorker } from 'msw/browser'
import { env } from '@/lib/env'
import { handlers } from './handlers'

/**
 * Start the in-browser mock API (development only). It never throws: mocks are
 * a convenience, and a failure here must not stop the app from rendering.
 *
 * Service workers only run in a "secure context": https:// or http://localhost.
 * A phone opening http://192.168.x.x:5173 (`make web-dev-lan`) is not one, so
 * mocking is skipped there with an explanation instead of a blank page.
 */
export async function startMockWorker(): Promise<void> {
  if (!window.isSecureContext || !('serviceWorker' in navigator)) {
    console.warn(
      `[dev] API mocking (MSW) is off: service workers need https:// or http://localhost, ` +
        `but this page is ${window.location.origin}. API calls will go to ${env.apiUrl}.`,
    )
    return
  }
  try {
    // Intercept matching requests; let everything else (assets, HMR) pass through.
    await setupWorker(...handlers).start({ onUnhandledFrame: 'bypass' })
  } catch (error) {
    console.warn(
      `[dev] API mocking (MSW) failed to start; API calls will go to ${env.apiUrl}.`,
      error,
    )
  }
}
