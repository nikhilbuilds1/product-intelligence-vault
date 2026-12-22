import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { AppProviders } from '@/app/providers'
import { createAppRouter } from '@/app/router'
import { env } from '@/lib/env'
import './index.css'

/**
 * In development, start the MSW service worker BEFORE rendering, so the very
 * first API request is already intercepted. `import.meta.env.DEV` is replaced
 * with `false` in production builds, so the bundler drops this branch and MSW
 * never ships to users.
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

void enableMocking().then(() => {
  createRoot(rootElement).render(
    <StrictMode>
      <AppProviders mode={env.appMode}>
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>,
  )
})
