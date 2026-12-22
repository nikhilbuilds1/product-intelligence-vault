# 0009. Contract-first OpenAPI with generated TypeScript types

- **Status:** Accepted
- **Date:** 2026-12-22

## Context
The frontend (TypeScript) and backend (Go) must agree on request/response shapes. Hand-written duplicate types drift silently.

## Decision
`api/openapi.yaml` (OpenAPI 3.1) is the source of truth. TS types are generated with `openapi-typescript` into `apps/web/src/lib/api/schema.d.ts` (never edited by hand). Go handlers are written to match; contract tests check that responses validate against the spec. Errors use RFC 9457 Problem Details with a `code` extension.

## Consequences
- Type errors appear at compile time when the contract changes.
- The spec must be updated in the same PR as handler changes (CI checks that generated types are up to date).
