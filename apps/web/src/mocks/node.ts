import { setupServer } from 'msw/node'
import { handlers } from './handlers'

/** The same handlers as the browser worker, intercepting fetch in Vitest (Node). */
export const server = setupServer(...handlers)
