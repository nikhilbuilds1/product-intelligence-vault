import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

const worker = setupWorker(...handlers)

/** Intercept matching requests in the browser; let everything else (assets, HMR) pass through. */
export async function startMockWorker(): Promise<void> {
  await worker.start({ onUnhandledFrame: 'bypass' })
}
