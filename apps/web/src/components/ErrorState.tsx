import { TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'

interface ErrorStateProps {
  title?: string
  description?: ReactNode
  /** If provided, a "Try again" button is shown. */
  onRetry?: () => void
  /** Extra actions, e.g. a link home. */
  children?: ReactNode
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'An unexpected error occurred. Please try again.',
  onRetry,
  children,
}: ErrorStateProps) {
  return (
    <section
      role="alert"
      className="flex flex-col items-center rounded-xl border px-6 py-14 text-center"
    >
      <div className="mb-4 flex size-11 items-center justify-center rounded-lg border border-destructive/30 bg-destructive/10">
        <TriangleAlert aria-hidden="true" className="size-5 text-destructive" />
      </div>
      <h2 className="text-base font-medium">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-pretty text-muted-foreground">{description}</p>
      {onRetry || children ? (
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {onRetry ? <Button onClick={onRetry}>Try again</Button> : null}
          {children}
        </div>
      ) : null}
    </section>
  )
}
