import { act, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockMatchMedia } from '@/test/match-media'
import { ThemeProvider } from './ThemeProvider'
import { THEME_STORAGE_KEY, useTheme } from './theme-context'

function ThemeProbe() {
  const { theme, resolvedTheme, setTheme } = useTheme()
  return (
    <div>
      <p>
        {theme}/{resolvedTheme}
      </p>
      <button
        type="button"
        onClick={() => {
          setTheme('dark')
        }}
      >
        Dark
      </button>
    </div>
  )
}

const html = document.documentElement

describe('ThemeProvider', () => {
  beforeEach(() => {
    localStorage.clear()
    html.classList.remove('dark')
  })

  it('follows the OS preference when set to "system", including live changes', () => {
    const media = mockMatchMedia(false)
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    )
    expect(screen.getByText('system/light')).toBeInTheDocument()
    expect(html).not.toHaveClass('dark')

    act(() => {
      media.setSystemDark(true)
    })
    expect(screen.getByText('system/dark')).toBeInTheDocument()
    expect(html).toHaveClass('dark')
  })

  it('applies and persists an explicit choice', async () => {
    mockMatchMedia(false)
    const user = userEvent.setup()
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Dark' }))

    expect(screen.getByText('dark/dark')).toBeInTheDocument()
    expect(html).toHaveClass('dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
  })

  it('restores a saved choice and ignores invalid stored values', () => {
    mockMatchMedia(false)
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    const { unmount } = render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    )
    expect(screen.getByText('dark/dark')).toBeInTheDocument()
    unmount()

    localStorage.setItem(THEME_STORAGE_KEY, 'purple')
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    )
    expect(screen.getByText('system/light')).toBeInTheDocument()
  })

  it('still works when storage is unavailable (e.g. private browsing)', async () => {
    mockMatchMedia(false)
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const user = userEvent.setup()
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Dark' }))
    expect(html).toHaveClass('dark')
  })

  it('removes its OS listener on unmount (no leaks)', () => {
    const media = mockMatchMedia(false)
    const { unmount } = render(<ThemeProvider>{null}</ThemeProvider>)
    expect(media.listenerCount()).toBe(1)
    unmount()
    expect(media.listenerCount()).toBe(0)
  })

  it('throws a clear error when useTheme is used outside the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(() => renderHook(() => useTheme())).toThrow(/inside <ThemeProvider>/)
  })
})
