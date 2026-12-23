import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AppModeContext, useAppMode } from './app-mode'

describe('useAppMode', () => {
  it('returns the provided mode', () => {
    const { result } = renderHook(() => useAppMode(), {
      wrapper: ({ children }) => <AppModeContext value="personal">{children}</AppModeContext>,
    })
    expect(result.current).toBe('personal')
  })

  it('throws outside the provider instead of guessing a mode', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(() => renderHook(() => useAppMode())).toThrow(/inside <AppProviders>/)
  })
})
