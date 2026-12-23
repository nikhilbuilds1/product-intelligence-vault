import { Monitor, Moon, Sun } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { useTheme, type Theme } from '@/app/theme/theme-context'
import { cn } from '@/lib/utils'

const THEME_OPTIONS: readonly { value: Theme; label: string; icon: LucideIcon }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
]

export function SettingsPage() {
  const { theme, setTheme } = useTheme()

  return (
    <div className="space-y-8">
      <PageHeader title="Settings" description="Preferences for this device." />

      <section aria-labelledby="appearance-heading" className="space-y-4">
        <h2 id="appearance-heading" className="text-sm font-medium">
          Appearance
        </h2>
        {/* Native radio inputs: keyboard (arrow keys) and screen-reader support for free. */}
        <fieldset className="grid max-w-md grid-cols-3 gap-2">
          <legend className="sr-only">Theme</legend>
          {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
            <label
              key={value}
              className={cn(
                'flex cursor-pointer flex-col items-center gap-2 rounded-lg border p-3 text-sm transition-colors',
                'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                theme === value ? 'border-foreground bg-accent' : 'hover:bg-accent/50',
              )}
            >
              <input
                type="radio"
                name="theme"
                value={value}
                checked={theme === value}
                onChange={() => {
                  setTheme(value)
                }}
                className="sr-only"
              />
              <Icon aria-hidden="true" className="size-4" />
              {label}
            </label>
          ))}
        </fieldset>
      </section>
    </div>
  )
}
