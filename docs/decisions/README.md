# Architecture Decision Records

Short records of significant decisions: context, decision, consequences. Never edit an accepted ADR's decision. Supersede it with a new one.

| # | Decision | Status |
|---|---|---|
| [0001](0001-cloud-first-lightweight-dev.md) | Cloud-first; lightweight development machine | Accepted |
| [0002](0002-two-isolated-environments.md) | Two isolated deployments: personal and demo | Accepted |
| [0003](0003-ai-disabled-in-personal.md) | AI disabled in personal env as a hard, layered constraint | Accepted |
| [0004](0004-go-api-single-data-gateway.md) | Go API is the only data gateway; Supabase used for auth only from the browser | Accepted |
| [0005](0005-postgres-job-queue.md) | Postgres-backed job queue inside the API process | Accepted |
| [0006](0006-fts-before-vectors.md) | Postgres FTS before embeddings; simplicity rule | Accepted |
| [0007](0007-gemini-document-understanding.md) | Gemini document understanding instead of an OCR engine (demo only) | Accepted |
| [0008](0008-ai-sandbox-consent.md) | Live AI only in a consent-gated, 24-hour sandbox | Accepted |
| [0009](0009-contract-first-openapi.md) | Contract-first OpenAPI with generated TS types | Accepted |
| [0010](0010-goose-migrations.md) | goose migrations embedded in Go (no Supabase CLI/Docker) | Accepted |
| [0011](0011-frontend-toolchain.md) | Frontend toolchain versions (TS 6, ESLint 10, Vite 8, React Router 8, MSW 3) | Accepted |
| [0012](0012-build-time-frontend-variants.md) | Build-time frontend variants (`__DEMO_BUILD__`) and env validation | Accepted |

Template: copy [`template.md`](template.md).
