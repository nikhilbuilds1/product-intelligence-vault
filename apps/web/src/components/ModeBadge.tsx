import { useAppMode } from '@/app/app-mode'
import { cn } from '@/lib/utils'

export function ModeBadge() {
  const mode = useAppMode()
  return (
    <span
      className={cn(
        'rounded-full border px-2 py-0.5 text-[11px] leading-none font-medium',
        mode === 'demo'
          ? 'border-warning/40 bg-warning/10 text-warning-foreground'
          : 'text-muted-foreground',
      )}
    >
      {mode === 'demo' ? 'Demo' : 'Personal'}
    </span>
  )
}
