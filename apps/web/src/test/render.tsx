import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, type RouteObject } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { AppProviders } from '@/app/providers'
import { createRoutes } from '@/app/router'
import type { AppMode } from '@/lib/env'

interface RenderAppOptions {
  route?: string
  mode?: AppMode
  /** Override the route tree (e.g. to inject a component that throws). */
  routes?: RouteObject[]
}

/**
 * Render the real route tree in memory (no browser URL), through the same
 * providers as production. Returns a userEvent instance for realistic
 * interactions (focus, keyboard, pointer), not synthetic fireEvent calls.
 */
export function renderApp({ route = '/', mode = 'demo', routes }: RenderAppOptions = {}) {
  const router = createMemoryRouter(routes ?? createRoutes(mode), { initialEntries: [route] })
  const user = userEvent.setup()
  const utils = render(
    <AppProviders mode={mode}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return { ...utils, router, user }
}
