import { Monitor, Moon, Sun } from 'lucide-react'
import { useTheme, type Theme } from '@/app/theme/theme-context'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const LABELS: Record<Theme, string> = { light: 'Light', dark: 'Dark', system: 'System' }

function isTheme(value: string): value is Theme {
  return value in LABELS
}

/**
 * Radix's DropdownMenu supplies the hard accessibility parts (focus trapping,
 * arrow-key navigation, Escape to close, ARIA roles); shadcn supplies styling
 * as code we own.
 */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, resolvedTheme, setTheme } = useTheme()
  const Icon = resolvedTheme === 'dark' ? Moon : Sun

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {compact ? (
          <Button variant="ghost" size="icon" aria-label={`Theme: ${LABELS[theme]}`}>
            <Icon aria-hidden="true" />
          </Button>
        ) : (
          <Button variant="ghost" className="w-full justify-start text-muted-foreground">
            <Icon aria-hidden="true" />
            Theme: {LABELS[theme]}
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align={compact ? 'end' : 'start'} className="w-40">
        <DropdownMenuLabel>Appearance</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={theme}
          onValueChange={(value) => {
            if (isTheme(value)) setTheme(value)
          }}
        >
          <DropdownMenuRadioItem value="light">
            <Sun aria-hidden="true" /> Light
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">
            <Moon aria-hidden="true" /> Dark
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">
            <Monitor aria-hidden="true" /> System
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
