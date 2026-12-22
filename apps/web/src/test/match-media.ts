import { vi } from 'vitest'

/**
 * jsdom doesn't implement window.matchMedia. This fake supports the one query
 * we use, and lets a test simulate the OS switching between light and dark.
 */
export function mockMatchMedia(initiallyDark = false) {
  let matches = initiallyDark
  const listeners = new Set<(event: MediaQueryListEvent) => void>()

  const mql = {
    get matches() {
      return matches
    },
    media: '(prefers-color-scheme: dark)',
    onchange: null,
    addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
      listeners.add(listener)
    },
    removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
      listeners.delete(listener)
    },
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }

  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => mql),
  )

  return {
    /** Simulate the OS colour-scheme changing. */
    setSystemDark(dark: boolean) {
      matches = dark
      for (const listener of listeners) {
        listener({ matches: dark } as MediaQueryListEvent)
      }
    },
    listenerCount: () => listeners.size,
  }
}
