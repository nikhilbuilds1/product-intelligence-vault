import { useEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation, useNavigation } from 'react-router'
import { useAppMode } from '@/app/app-mode'
import { navItemsFor, type NavItem } from '@/app/navigation'
import { ModeBadge } from '@/components/ModeBadge'
import { PrivacyBanner } from '@/components/PrivacyBanner'
import { ThemeToggle } from '@/components/ThemeToggle'
import { cn } from '@/lib/utils'

/**
 * Responsive application frame.
 *  - ≥ md (768 px): fixed left sidebar.
 *  - < md: top bar + bottom tab bar (thumb-reachable on phones).
 * Pages render into <Outlet />; this component never knows which page is shown.
 */
export function AppShell() {
  const mode = useAppMode()
  const items = navItemsFor(mode)
  const bottomItems = items.filter((item) => item.inBottomBar)
  // Data routers keep the current page visible while the next page's code loads;
  // "loading" lets us show a progress hint instead of a blank screen.
  const isNavigating = useNavigation().state === 'loading'
  const { pathname } = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  const previousPathname = useRef(pathname)

  // Client-side navigation doesn't reload the page, so the browser neither
  // resets focus nor announces anything: a screen-reader user hears nothing
  // after clicking a link. Move focus to the new page's <h1> (or <main> if a
  // page has none), which announces it. Comparing with the previous path skips
  // the first load (and StrictMode's second effect run in development).
  useEffect(() => {
    if (previousPathname.current === pathname) return
    previousPathname.current = pathname
    const main = mainRef.current
    const heading = main?.querySelector<HTMLElement>('h1')
    ;(heading ?? main)?.focus()
  }, [pathname])

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-background px-3 py-2 text-sm shadow focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      {isNavigating ? (
        <div
          role="progressbar"
          aria-label="Loading page"
          className="fixed inset-x-0 top-0 z-50 h-0.5 animate-pulse bg-primary"
        />
      ) : null}

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r bg-sidebar text-sidebar-foreground md:flex">
        <div className="flex h-14 items-center gap-2 px-4">
          <AppName />
          <ModeBadge />
        </div>
        <nav aria-label="Main" className="flex-1 overflow-y-auto px-2 py-2">
          <ul className="space-y-0.5">
            {items.map((item) => (
              <li key={item.to}>
                <SidebarLink item={item} />
              </li>
            ))}
          </ul>
        </nav>
        <div className="border-t p-2">
          <ThemeToggle />
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/85 px-4 backdrop-blur md:hidden">
        <div className="flex items-center gap-2">
          <AppName />
          <ModeBadge />
        </div>
        <ThemeToggle compact />
      </header>

      <div className="md:pl-60">
        <PrivacyBanner />
        <main
          ref={mainRef}
          id="main"
          tabIndex={-1}
          className="mx-auto w-full max-w-5xl px-4 pt-6 pb-28 outline-none md:px-8 md:pt-10 md:pb-12"
        >
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <ul
          className="grid"
          style={{ gridTemplateColumns: `repeat(${String(bottomItems.length)}, minmax(0, 1fr))` }}
        >
          {bottomItems.map((item) => (
            <li key={item.to}>
              <BottomBarLink item={item} />
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

function AppName() {
  return (
    <span className="flex items-center gap-2 text-sm font-semibold tracking-tight">
      <img src="/favicon.svg" alt="" className="size-6" />
      Vault
    </span>
  )
}

// NavLink sets aria-current="page" on the active link automatically.
// `end` on "/" stops the dashboard link matching every route.
function SidebarLink({ item }: { item: NavItem }) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors',
          'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
          isActive
            ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
            : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
        )
      }
    >
      <Icon aria-hidden="true" className="size-4" />
      {item.label}
    </NavLink>
  )
}

function BottomBarLink({ item }: { item: NavItem }) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      className={({ isActive }) =>
        cn(
          // min-h-14 ≈ 56 px: comfortably above the 44–48 px touch-target guideline.
          'flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] transition-colors',
          'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset',
          isActive ? 'font-medium text-foreground' : 'text-muted-foreground',
        )
      }
    >
      <Icon aria-hidden="true" className="size-5" />
      {item.label}
    </NavLink>
  )
}
