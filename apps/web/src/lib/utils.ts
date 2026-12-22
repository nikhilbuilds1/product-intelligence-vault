/**
 * Compose class names conditionally and resolve Tailwind conflicts (last wins):
 * cn('px-2', isWide && 'px-4') → 'px-4'.
 *
 * Provided by `cn` (published by shadcn; a compiled drop-in for clsx +
 * tailwind-merge), which shadcn/ui components import directly. Our own code
 * imports it from here so there's one import path to change if that ever moves.
 */
export { cn } from 'cn'
