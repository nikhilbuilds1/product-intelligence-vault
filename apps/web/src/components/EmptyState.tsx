import type { LucideIcon } from 'lucide-react'
import { useId, type ReactNode } from 'react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: ReactNode
  /** Usually one primary action (a Button or Link). */
  action?: ReactNode
}

/**
 * Shown when a list or page has no content yet. A good empty state explains
 * what will appear here and offers the next step, rather than a blank page.
 */
export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  // useId gives a stable, unique id per instance, which is safe when two empty states share a page.
  const titleId = useId()
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col items-center rounded-xl border border-dashed px-6 py-14 text-center"
    >
      <div className="mb-4 flex size-11 items-center justify-center rounded-lg border bg-muted/50">
        <Icon aria-hidden="true" className="size-5 text-muted-foreground" />
      </div>
      <h2 id={titleId} className="text-base font-medium">
        {title}
      </h2>
      <p className="mt-1 max-w-sm text-sm text-pretty text-muted-foreground">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </section>
  )
}
