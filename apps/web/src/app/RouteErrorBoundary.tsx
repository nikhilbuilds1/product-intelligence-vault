import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { ErrorState } from '@/components/ErrorState'
import { Button } from '@/components/ui/button'
import { useDocumentTitle } from '@/lib/use-document-title'

/**
 * Rendered by React Router when a route throws during render or while loading
 * (e.g. a lazy chunk fails to download after a redeploy). Without it, one broken
 * page would blank the whole app.
 */
export function RouteErrorBoundary() {
  const error = useRouteError()
  const notFound = isRouteErrorResponse(error) && error.status === 404
  useDocumentTitle(notFound ? 'Page not found' : 'Something went wrong')

  // Kept for loaders (from M6) that throw a 404, e.g. another user's resource.
  if (notFound) {
    return (
      <div className="p-6">
        <ErrorState title="Page not found" description="This page doesn't exist." />
      </div>
    )
  }

  // Logging happens once per error in RouterProvider's onError (main.tsx), not
  // here: this component can re-render. Never render raw messages either.
  return (
    <div className="p-6">
      <ErrorState
        description="This page failed to load. If the app was just updated, reloading usually fixes it."
        onRetry={() => {
          window.location.reload()
        }}
      >
        <Button asChild variant="outline">
          <Link to="/">Back to dashboard</Link>
        </Button>
      </ErrorState>
    </div>
  )
}
