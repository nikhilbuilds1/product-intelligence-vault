import { describe, expect, it } from 'vitest'
import { parseEnv } from './env'

describe('parseEnv', () => {
  it('applies safe defaults', () => {
    expect(parseEnv({})).toEqual({
      appMode: 'demo',
      apiMocking: false,
      apiUrl: 'http://localhost:8080',
    })
  })

  it('reads explicit values and trims trailing slashes from the API URL', () => {
    const env = parseEnv({
      VITE_APP_MODE: 'personal',
      VITE_API_URL: 'https://api.example.test///',
      VITE_API_MOCKING: 'off',
    })
    expect(env).toEqual({
      appMode: 'personal',
      apiMocking: false,
      apiUrl: 'https://api.example.test',
    })
  })

  it('enables API mocking by default only in development', () => {
    expect(parseEnv({ DEV: true }).apiMocking).toBe(true)
    expect(parseEnv({ DEV: true, VITE_API_MOCKING: 'off' }).apiMocking).toBe(false)
    // A production build can never turn mocking on, even if misconfigured.
    expect(parseEnv({ DEV: false, VITE_API_MOCKING: 'msw' }).apiMocking).toBe(false)
  })

  it('rejects an unknown app mode with a readable error', () => {
    expect(() => parseEnv({ VITE_APP_MODE: 'prod' })).toThrow(/Invalid frontend configuration/)
  })

  it('rejects a malformed API URL', () => {
    expect(() => parseEnv({ VITE_API_URL: 'not a url' })).toThrow(/VITE_API_URL/)
  })
})
