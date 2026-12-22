# API

REST/JSON over HTTPS. The machine-readable contract will live in [`api/openapi.yaml`](../api/openapi.yaml) (from M2) and is the source of truth; this page is the human-readable guide.

## Conventions

| Topic | Convention |
|---|---|
| Base path | `/v1` (health endpoints at the root) |
| Auth | `Authorization: Bearer <Supabase access token>`; verified in Go against the project's JWKS |
| IDs | UUIDs |
| Ownership | All resources are scoped to the caller. Another user's resource returns `404 NOT_FOUND` (never `403`), so IDs don't leak |
| Pagination | Cursor-based: `?limit=20&cursor=<opaque>` → `{ items, next_cursor }` |
| Dates | `date` fields as `YYYY-MM-DD`; timestamps as RFC 3339 UTC; the UI displays IST |
| Money | integer minor units (`purchase_price_minor` in paise) + `currency` |
| Idempotency | Mutations that create records accept an `Idempotency-Key` header |
| Long work | Returns `202` with a resource whose `status` the client polls |

## Errors

[RFC 9457 Problem Details](https://www.rfc-editor.org/rfc/rfc9457), `Content-Type: application/problem+json`, with a stable `code` extension that clients switch on:

```json
{
  "type": "/problems/ai-disabled",
  "title": "AI processing is disabled",
  "status": 403,
  "code": "AI_DISABLED",
  "detail": "AI features are not available in the personal environment."
}
```

| code | status | meaning |
|---|---|---|
| `VALIDATION` | 400/422 | invalid input; `errors[]` lists fields |
| `UNAUTHENTICATED` | 401 | missing/invalid/expired token |
| `NOT_ALLOWLISTED` | 403 | personal env: email not on allowlist |
| `AI_DISABLED` | 403 | AI endpoint called in the personal env |
| `CONSENT_REQUIRED` | 400 | sandbox processing without `consent: true` |
| `NOT_FOUND` | 404 | doesn't exist **or** belongs to another user |
| `DUPLICATE_DOCUMENT` | 409 | same file (sha256) already uploaded |
| `ACCOUNT_NOT_EMPTY` | 409 | import into an account that has data |
| `FILE_TOO_LARGE` | 413 | over the size limit |
| `TOO_MANY_PAGES` | 422 | over the page limit |
| `UNSUPPORTED_FILE` | 415 | not PDF/JPG/PNG (checked by magic bytes) |
| `IMPORT_INVALID` | 422 | bad manifest, hash mismatch, schema error |
| `QUOTA_EXHAUSTED` | 429 | AI cap reached; includes `retry_at` |
| `AI_UNAVAILABLE` | 503 | provider down or erroring |
| `DATABASE_UNAVAILABLE` | 503 | database paused/unreachable |

## Endpoints

Status: **planned** unless marked otherwise. Env column: **B** = both, **D** = demo only.

| Method | Path | Env | Purpose | Milestone |
|---|---|---|---|---|
| GET | `/healthz` | B | process alive (no DB) | M2 |
| GET | `/readyz` | B | process + DB reachable | M2 |
| GET | `/v1/me` | B | profile, `capabilities`, quota remaining | M4 |
| DELETE | `/v1/me` | B | delete all data and the account | M18 |
| POST | `/v1/demo/seed` | D | seed sample data into an anonymous account | M19 |
| GET | `/v1/dashboard` | B | aggregates | M7 |
| GET/POST | `/v1/products` | B | search/list, create | M5 |
| GET/PATCH/DELETE | `/v1/products/{id}` | B | read, update, delete | M5 |
| GET | `/v1/products/{id}/timeline` | B | history | M7 |
| GET/POST | `/v1/products/{id}/service-records` | B | service history | M14 |
| PATCH/DELETE | `/v1/service-records/{id}` | B | | M14 |
| POST | `/v1/documents` | B | upload → `202` | M8 |
| GET | `/v1/documents` | B | list/search/filter | M8 |
| GET/DELETE | `/v1/documents/{id}` | B | metadata + latest proposal (polled) | M8 |
| GET | `/v1/documents/{id}/file` | B | `302` → 60 s signed URL | M8 |
| POST | `/v1/documents/{id}/retry` | B | retry failed processing | M9 |
| POST | `/v1/documents/{id}/confirm` | B | confirm proposal → authoritative records | M10 |
| POST | `/v1/documents/{id}/reject` | B | discard proposal | M10 |
| POST | `/v1/documents/{id}/explanation` | D* | explanation (*personal: `AI_DISABLED`) | M13 |
| POST | `/v1/sandbox/documents` | D | sandbox upload (2 MB / 3 pages) → `awaiting_consent` | M12 |
| GET | `/v1/sandbox/documents` | D | non-expired sandbox docs | M12 |
| POST | `/v1/sandbox/documents/{id}/process` | D | `{consent: true}` required | M12 |
| POST | `/v1/sources/url` | B | ingest official policy URL | M17 |
| GET/POST | `/v1/warranties` | B | list (status filter), create | M14 |
| PATCH/DELETE | `/v1/warranties/{id}` | B | | M14 |
| POST | `/v1/products/{id}/questions` | D* | Q&A with citations (*personal: `AI_DISABLED`) | M16 |
| GET | `/v1/export` | B | ZIP export (`piv-export` v1) | M18 |
| POST | `/v1/import` | B | restore ZIP into empty account | M18 |
| POST | `/v1/feedback` | B | feedback | M19 |
| GET | `/v1/admin/usage` | B | awake hours + AI usage (`OPS_TOKEN`) | M19 |
