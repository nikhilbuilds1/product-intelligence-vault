import { beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { describeError, reportError } from './report-error'

const SENSITIVE = 'https://storage.example/doc.pdf?token=abc123'

// The shape React Router gives a thrown loader response (an ErrorResponse).
const routeErrorResponse = {
  status: 404,
  statusText: 'Not Found',
  internal: false,
  data: SENSITIVE,
}

describe('reportError', () => {
  let log: MockInstance<typeof console.error>

  beforeEach(() => {
    log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })

  it('logs only the error kind in production, never the message', () => {
    vi.stubEnv('DEV', false)
    reportError('Route error', new TypeError(`Failed to fetch ${SENSITIVE}`))

    expect(log).toHaveBeenCalledExactlyOnceWith('[Route error]', 'TypeError')
    expect(JSON.stringify(log.mock.calls)).not.toContain('token=abc123')
  })

  it('logs the full error in development', () => {
    vi.stubEnv('DEV', true)
    const error = new Error(SENSITIVE)
    reportError('Route error', error)
    expect(log).toHaveBeenCalledWith('[Route error]', error)
  })
})

describe('describeError', () => {
  it.each([
    ['an Error subclass', new RangeError('x'), 'RangeError'],
    ['a route error response', routeErrorResponse, 'HTTP 404'],
    ['a thrown string', 'raw text', 'string'],
    ['a thrown object', { secret: SENSITIVE }, 'object'],
  ])('describes %s without its content', (_case, error, expected) => {
    expect(describeError(error)).toBe(expected)
  })
})
