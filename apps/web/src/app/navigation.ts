import {
  FileText,
  FlaskConical,
  LayoutDashboard,
  Package,
  Settings,
  ShieldCheck,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { AppMode } from '@/lib/env'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  /** Environments in which the item is shown. */
  modes: readonly AppMode[]
  /** Shown in the mobile bottom bar (max 5 items fit comfortably at 360 px). */
  inBottomBar: boolean
}

const BOTH: readonly AppMode[] = ['demo', 'personal']

/** Single source of truth for navigation: drives the sidebar and the bottom bar. */
export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, modes: BOTH, inBottomBar: true },
  { to: '/products', label: 'Products', icon: Package, modes: BOTH, inBottomBar: true },
  { to: '/documents', label: 'Documents', icon: FileText, modes: BOTH, inBottomBar: true },
  { to: '/warranties', label: 'Warranties', icon: ShieldCheck, modes: BOTH, inBottomBar: true },
  // Deleted from personal bundles at build time (see vite-env.d.ts).
  ...(__DEMO_BUILD__
    ? [
        {
          to: '/sandbox',
          label: 'AI Sandbox',
          icon: FlaskConical,
          modes: ['demo'] as const,
          inBottomBar: false,
        },
      ]
    : []),
  { to: '/settings', label: 'Settings', icon: Settings, modes: BOTH, inBottomBar: true },
]

export function navItemsFor(mode: AppMode): NavItem[] {
  return NAV_ITEMS.filter((item) => item.modes.includes(mode))
}
