import { describe, expect, it } from 'vitest'
import { parseEnv } from './env-schema'

const dev = { production: false }
const prod = { production: true }
const validProd = { VITE_APP_MODE: 'personal', VITE_API_URL: 'https://api.example.test' }

describe('parseEnv: development', () => {
  it('applies convenient defaults', () => {
    expect(parseEnv({}, dev)).toEqual({
      appMode: 'demo',
      apiMocking: true,
      apiUrl: 'http://localhost:8080',
    })
  })

  it('reads explicit values and trims trailing slashes from the API URL', () => {
    expect(
      parseEnv(
        {
          VITE_APP_MODE: 'personal',
          VITE_API_URL: 'http://localhost:9000///',
          VITE_API_MOCKING: 'off',
        },
        dev,
      ),
    ).toEqual({ appMode: 'personal', apiMocking: false, apiUrl: 'http://localhost:9000' })
  })

  it('treats empty values as unset', () => {
    expect(parseEnv({ VITE_APP_MODE: '', VITE_API_URL: '' }, dev).appMode).toBe('demo')
  })
})

describe('parseEnv: production', () => {
  it('accepts a complete configuration and never enables mocking', () => {
    expect(parseEnv({ ...validProd, VITE_API_MOCKING: 'msw' }, prod)).toEqual({
      appMode: 'personal',
      apiMocking: false,
      apiUrl: 'https://api.example.test',
    })
  })

  it.each([
    [
      'VITE_APP_MODE missing',
      { VITE_API_URL: validProd.VITE_API_URL },
      /VITE_APP_MODE: is required/,
    ],
    ['VITE_APP_MODE empty', { ...validProd, VITE_APP_MODE: '' }, /VITE_APP_MODE: is required/],
    ['VITE_API_URL missing', { VITE_APP_MODE: 'demo' }, /VITE_API_URL: is required/],
    ['unknown mode', { ...validProd, VITE_APP_MODE: 'prod' }, /must be "demo" or "personal"/],
    ['malformed URL', { ...validProd, VITE_API_URL: 'not a url' }, /must be an https/],
    ['plain http URL', { ...validProd, VITE_API_URL: 'http://api.example.test' }, /https/],
    ['localhost URL', { ...validProd, VITE_API_URL: 'https://localhost:8080' }, /localhost/],
    ['loopback IP URL', { ...validProd, VITE_API_URL: 'https://127.0.0.1' }, /localhost/],
  ])('fails when %s', (_case, raw, message) => {
    expect(() => parseEnv(raw, prod)).toThrow(message)
  })

  it('reports every problem at once', () => {
    expect(() => parseEnv({}, prod)).toThrow(/VITE_APP_MODE[\s\S]*VITE_API_URL/)
  })
})

describe('parseEnv: variable names (all environments)', () => {
  it.each([
    ['VITE_GEMINI_API_KEY', /looks like a secret/],
    ['VITE_SUPABASE_SECRET', /looks like a secret/],
    ['VITE_ACCESS_TOKEN', /looks like a secret/],
    ['VITE_DB_PASSWORD', /looks like a secret/],
    ['VITE_api_key', /looks like a secret/],
    ['VITE_FEATURE_X', /unknown variable/],
  ])('rejects %s', (name, message) => {
    expect(() => parseEnv({ ...validProd, [name]: 'x' }, prod)).toThrow(message)
    expect(() => parseEnv({ [name]: 'x' }, dev)).toThrow(message)
  })

  it('rejects a secret-looking name even when its value is empty', () => {
    expect(() => parseEnv({ VITE_GEMINI_API_KEY: '' }, dev)).toThrow(/looks like a secret/)
  })

  it('ignores non-VITE variables (they are never bundled)', () => {
    expect(() => parseEnv({ ...validProd, NODE_ENV: 'production' }, prod)).not.toThrow()
  })
})
