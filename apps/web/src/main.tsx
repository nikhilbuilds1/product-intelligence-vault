import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { AppProviders } from '@/app/providers'
import { createAppRouter } from '@/app/router'
import { env } from '@/lib/env'
import { reportError } from '@/lib/report-error'
import './index.css'

/**
 * In development, start the MSW service worker BEFORE rendering, so the very
 * first API request is already intercepted. `import.meta.env.DEV` is replaced
 * with `false` in production builds, so the bundler drops this branch and MSW
 * never ships to users (CI inspects the bundle to prove it).
 */
async function enableMocking(): Promise<void> {
  if (import.meta.env.DEV && env.apiMocking) {
    const { startMockWorker } = await import('@/mocks/browser')
    await startMockWorker()
  }
}

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Missing #root element in index.html')

const router = createAppRouter(env.appMode)

// `finally`, not `then`: even if mocking fails unexpectedly (e.g. the mocks chunk
// can't load), the app still renders; the error is still reported in the console.
void enableMocking().finally(() => {
  // By default React logs errors caught by error boundaries with
  // console.error(error), even in production. Route them through reportError,
  // which logs only the error kind in production.
  createRoot(rootElement, {
    onCaughtError: (error) => {
      reportError('Render error', error)
    },
    onUncaughtError: (error) => {
      reportError('Uncaught error', error)
    },
  }).render(
    <StrictMode>
      <AppProviders mode={env.appMode}>
        {/* onError also replaces React Router's own raw console.error. Render
            errors (they carry errorInfo) are already reported by onCaughtError,
            so only loader/action errors are reported here. */}
        <RouterProvider
          router={router}
          onError={(error, { errorInfo }) => {
            if (!errorInfo) reportError('Route error', error)
          }}
        />
      </AppProviders>
    </StrictMode>,
  )
})
