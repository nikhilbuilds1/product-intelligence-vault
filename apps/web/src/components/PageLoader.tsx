/** Placeholder shown while a lazily loaded page's code is downloading. */
export function PageLoader() {
  return (
    <div role="status" aria-live="polite" className="space-y-6 p-4 md:p-8">
      <span className="sr-only">Loading…</span>
      <div className="h-7 w-48 animate-pulse rounded-md bg-muted" />
      <div className="h-4 w-80 max-w-full animate-pulse rounded-md bg-muted" />
      <div className="h-48 animate-pulse rounded-xl bg-muted" />
    </div>
  )
}
