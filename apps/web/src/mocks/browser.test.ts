import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const start = vi.fn<() => Promise<void>>()
vi.mock('msw/browser', () => ({ setupWorker: () => ({ start }) }))

// Imported after vi.mock (Vitest hoists the mock above imports anyway).
const { startMockWorker } = await import('./browser')

function setServiceWorkerSupport(supported: boolean) {
  if (supported) {
    Object.defineProperty(navigator, 'serviceWorker', { value: {}, configurable: true })
  } else {
    Reflect.deleteProperty(navigator, 'serviceWorker')
  }
}

describe('startMockWorker', () => {
  let warn: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    start.mockReset()
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  })

  afterEach(() => {
    setServiceWorkerSupport(false)
  })

  it('starts the worker in a secure context', async () => {
    vi.stubGlobal('isSecureContext', true)
    setServiceWorkerSupport(true)
    start.mockResolvedValue(undefined)

    await startMockWorker()
    expect(start).toHaveBeenCalledOnce()
    expect(warn).not.toHaveBeenCalled()
  })

  it('skips mocking with an explanation on an insecure origin (e.g. http://<LAN-IP>)', async () => {
    vi.stubGlobal('isSecureContext', false)

    await expect(startMockWorker()).resolves.toBeUndefined()
    expect(start).not.toHaveBeenCalled()
    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(/need https:\/\/ or http:\/\/localhost/),
    )
  })

  it('never throws when the worker fails to start, so the app still renders', async () => {
    vi.stubGlobal('isSecureContext', true)
    setServiceWorkerSupport(true)
    start.mockRejectedValue(new Error('registration failed'))

    await expect(startMockWorker()).resolves.toBeUndefined()
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/failed to start/), expect.any(Error))
  })
})
