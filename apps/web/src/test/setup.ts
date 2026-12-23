import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, vi } from 'vitest'
import { server } from '@/mocks/node'

// Any request without a handler fails the test, so tests can't silently hit a real network.
beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' })
})

afterEach(() => {
  cleanup() // unmount rendered trees (we don't enable Vitest globals, so RTL can't auto-register this)
  server.resetHandlers() // drop per-test handler overrides
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

afterAll(() => {
  server.close()
})
