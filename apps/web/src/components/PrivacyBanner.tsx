import { Lock, TriangleAlert } from 'lucide-react'
import { useAppMode } from '@/app/app-mode'

/** Always-visible statement of what happens to uploaded files in this environment. */
export function PrivacyBanner() {
  const mode = useAppMode()

  if (mode === 'demo') {
    return (
      <div
        role="note"
        className="flex items-center gap-2 border-b border-warning/30 bg-warning/10 px-4 py-2 text-xs md:px-8"
      >
        <TriangleAlert aria-hidden="true" className="size-3.5 shrink-0 text-warning" />
        <p>
          <span className="font-medium">Public demo.</span> Use fictional documents only; demo data
          is deleted after 7 days.
        </p>
      </div>
    )
  }

  return (
    <div
      role="note"
      className="flex items-center gap-2 border-b bg-muted/50 px-4 py-2 text-xs text-muted-foreground md:px-8"
    >
      <Lock aria-hidden="true" className="size-3.5 shrink-0" />
      <p>
        <span className="font-medium text-foreground">Personal vault.</span> AI processing is off;
        your documents are never sent to an AI service.
      </p>
    </div>
  )
}
