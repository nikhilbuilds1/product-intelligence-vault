import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { ErrorState } from '@/components/ErrorState'
import { Button } from '@/components/ui/button'

/**
 * Rendered by React Router when a route throws during render or while loading
 * (e.g. a lazy chunk fails to download after a redeploy). Without it, one broken
 * page would blank the whole app.
 */
export function RouteErrorBoundary() {
  const error = useRouteError()

  if (isRouteErrorResponse(error) && error.status === 404) {
    return (
      <div className="p-6">
        <ErrorState title="Page not found" description="This page doesn't exist." />
      </div>
    )
  }

  // Never render raw error messages: they can leak internals. Log for developers.
  console.error(error)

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
