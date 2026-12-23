import { createBrowserRouter, type RouteObject } from 'react-router'
import { AppShell } from '@/app/layouts/AppShell'
import { NotFoundPage } from '@/app/pages/NotFoundPage'
import { RouteErrorBoundary } from '@/app/RouteErrorBoundary'
import { PageLoader } from '@/components/PageLoader'
import type { AppMode } from '@/lib/env'

/*
 * Route-level code splitting: each page is a separate JS chunk, downloaded the
 * first time the user visits it. `lazy` returns route properties (here only
 * `Component`). The shell, error boundary and 404 page load eagerly because
 * every visit needs them.
 */
export function createRoutes(mode: AppMode): RouteObject[] {
  const pages: RouteObject[] = [
    {
      index: true,
      lazy: async () => ({
        Component: (await import('@/features/dashboard/pages/DashboardPage')).DashboardPage,
      }),
    },
    {
      path: 'products',
      lazy: async () => ({
        Component: (await import('@/features/products/pages/ProductsPage')).ProductsPage,
      }),
    },
    {
      path: 'documents',
      lazy: async () => ({
        Component: (await import('@/features/documents/pages/DocumentsPage')).DocumentsPage,
      }),
    },
    {
      path: 'warranties',
      lazy: async () => ({
        Component: (await import('@/features/warranties/pages/WarrantiesPage')).WarrantiesPage,
      }),
    },
    {
      path: 'settings',
      lazy: async () => ({
        Component: (await import('@/features/settings/pages/SettingsPage')).SettingsPage,
      }),
    },
  ]

  // The sandbox route doesn't exist in the personal app: /sandbox → 404 there.
  // `__DEMO_BUILD__` removes this block, and the SandboxPage chunk, from personal
  // bundles; `mode` keeps it testable in both modes.
  if (__DEMO_BUILD__ && mode === 'demo') {
    pages.push({
      path: 'sandbox',
      lazy: async () => ({
        Component: (await import('@/features/sandbox/pages/SandboxPage')).SandboxPage,
      }),
    })
  }

  return [
    {
      path: '/login',
      ErrorBoundary: RouteErrorBoundary,
      lazy: async () => ({
        Component: (await import('@/features/auth/pages/LoginPage')).LoginPage,
      }),
    },
    {
      path: '/',
      Component: AppShell,
      ErrorBoundary: RouteErrorBoundary,
      HydrateFallback: PageLoader,
      children: [
        {
          // Pathless layout route: a page error renders INSIDE the shell, so
          // navigation stays usable instead of the whole app being replaced.
          ErrorBoundary: RouteErrorBoundary,
          children: [...pages, { path: '*', Component: NotFoundPage }],
        },
      ],
    },
  ]
}

export function createAppRouter(mode: AppMode) {
  return createBrowserRouter(createRoutes(mode))
}
