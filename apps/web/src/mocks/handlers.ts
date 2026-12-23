import { http, HttpResponse } from 'msw/http'
import { env } from '@/lib/env'

/**
 * Mock API handlers shared by the browser (development) and Node (tests).
 * They mirror the real API contract; feature milestones add handlers next to
 * the endpoints they build. Only the health endpoint exists so far (M2).
 */
export const handlers = [
  http.get(`${env.apiUrl}/healthz`, () => HttpResponse.json({ status: 'ok' })),
]
