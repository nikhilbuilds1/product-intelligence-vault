import { act, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppShell } from '@/app/layouts/AppShell'
import { RouteErrorBoundary } from '@/app/RouteErrorBoundary'
import { mockMatchMedia } from '@/test/match-media'
import { renderApp } from '@/test/render'

// jsdom ignores CSS, so the sidebar AND the bottom bar are both "visible".
// The sidebar is the first "Main" navigation landmark.
function sidebarNav() {
  const [sidebar] = screen.getAllByRole('navigation', { name: 'Main' })
  if (!sidebar) throw new Error('sidebar navigation not found')
  return within(sidebar)
}

describe('AppShell', () => {
  beforeEach(() => {
    mockMatchMedia(false)
  })

  it('renders the dashboard and marks its nav link as the current page', async () => {
    renderApp({ route: '/' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
    expect(sidebarNav().getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('navigates between lazily loaded pages and moves the active state', async () => {
    const { user } = renderApp({ route: '/' })
    await screen.findByRole('heading', { level: 1, name: 'Dashboard' })

    await user.click(sidebarNav().getByRole('link', { name: 'Products' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Products' })).toBeInTheDocument()
    expect(sidebarNav().getByRole('link', { name: 'Products' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(sidebarNav().getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('shows the AI Sandbox and a demo privacy notice in the demo environment', async () => {
    renderApp({ route: '/sandbox', mode: 'demo' })
    expect(await screen.findByRole('heading', { level: 1, name: 'AI Sandbox' })).toBeInTheDocument()
    expect(sidebarNav().getByRole('link', { name: 'AI Sandbox' })).toBeInTheDocument()
    expect(screen.getByText(/Do not upload personal or confidential documents/)).toBeInTheDocument()
    expect(screen.getByText(/Use fictional documents only/)).toBeInTheDocument()
  })

  it('has no sandbox in the personal environment and states that AI is off', async () => {
    renderApp({ route: '/sandbox', mode: 'personal' })
    expect(await screen.findByRole('region', { name: 'Page not found' })).toBeInTheDocument()
    expect(sidebarNav().queryByRole('link', { name: 'AI Sandbox' })).not.toBeInTheDocument()
    expect(screen.getByText(/AI processing is off/)).toBeInTheDocument()
  })

  it('renders unknown routes as "not found" inside the shell, keeping navigation', async () => {
    renderApp({ route: '/does-not-exist' })
    expect(await screen.findByRole('region', { name: 'Page not found' })).toBeInTheDocument()
    expect(sidebarNav().getByRole('link', { name: 'Products' })).toBeInTheDocument()
  })

  it('contains a crashing page with an error boundary inside the shell', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    function Boom(): never {
      throw new Error('render failure')
    }
    renderApp({
      routes: [
        {
          path: '/',
          Component: AppShell,
          children: [
            { ErrorBoundary: RouteErrorBoundary, children: [{ index: true, Component: Boom }] },
          ],
        },
      ],
    })

    expect(await screen.findByRole('alert')).toHaveTextContent('This page failed to load')
    // The raw error message must not be shown to users.
    expect(screen.queryByText('render failure')).not.toBeInTheDocument()
    expect(sidebarNav().getByRole('link', { name: 'Dashboard' })).toBeInTheDocument()
  })

  it('offers a skip link to the main content', async () => {
    renderApp({ route: '/' })
    await screen.findByRole('heading', { level: 1, name: 'Dashboard' })
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main')
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main')
  })

  it('titles each page and does not move focus on the first load', async () => {
    renderApp({ route: '/' })
    await screen.findByRole('heading', { level: 1, name: 'Dashboard' })
    expect(document.title).toBe('Dashboard – Product Intelligence Vault')
    expect(document.body).toHaveFocus()
  })

  it('moves focus to the new page heading and updates the title after navigation', async () => {
    const { user } = renderApp({ route: '/' })
    await screen.findByRole('heading', { level: 1, name: 'Dashboard' })

    await user.click(sidebarNav().getByRole('link', { name: 'Warranties' }))

    const heading = await screen.findByRole('heading', { level: 1, name: 'Warranties' })
    expect(heading).toHaveFocus()
    expect(document.title).toBe('Warranties – Product Intelligence Vault')
  })

  it('focuses <main> when the new page has no <h1> (e.g. not found)', async () => {
    const { router } = renderApp({ route: '/' })
    await screen.findByRole('heading', { level: 1, name: 'Dashboard' })

    await act(() => router.navigate('/missing'))

    await screen.findByRole('region', { name: 'Page not found' })
    expect(screen.getByRole('main')).toHaveFocus()
    expect(document.title).toBe('Page not found – Product Intelligence Vault')
  })
})
