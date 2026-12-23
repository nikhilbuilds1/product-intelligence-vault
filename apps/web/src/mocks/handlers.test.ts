import { http, HttpResponse } from 'msw/http'
import { describe, expect, it } from 'vitest'
import { env } from '@/lib/env'
import { server } from './node'

describe('MSW wiring', () => {
  it('serves the mocked health endpoint to fetch', async () => {
    const response = await fetch(`${env.apiUrl}/healthz`)
    expect(response.ok).toBe(true)
    expect(await response.json()).toEqual({ status: 'ok' })
  })

  it('lets a test override a handler for one scenario', async () => {
    server.use(http.get(`${env.apiUrl}/healthz`, () => new HttpResponse(null, { status: 503 })))
    const response = await fetch(`${env.apiUrl}/healthz`)
    expect(response.status).toBe(503)
  })
})
