# Architecture

Living document describing the system **as built**. The reasoning behind the design is in [phase-1-discovery.md](phase-1-discovery.md) and the [ADRs](decisions/). Sections marked *(planned)* are not implemented yet.

_Last updated: M0 (22 Dec 2026)._

## 1. System overview

```
        PUBLIC DEMO                                   PERSONAL
┌──────────────────────────┐            ┌──────────────────────────┐
│ Cloudflare Pages (PWA)   │            │ Cloudflare Pages (PWA)   │
│ VITE_APP_MODE=demo       │            │ VITE_APP_MODE=personal   │
└────────────┬─────────────┘            └────────────┬─────────────┘
             │ HTTPS + Supabase JWT                  │ HTTPS + Supabase JWT
┌────────────▼─────────────┐            ┌────────────▼─────────────┐
│ Render: api-demo (Go)    │            │ Render: api-personal (Go)│
│ API + in-process worker  │            │ built with -tags personal│
│ AI_PROVIDER=gemini       │            │ AI_PROVIDER=disabled     │
└──┬────────────┬──────────┘            └────────────┬─────────────┘
   │     ┌──────▼───────┐                            │
   │     │ Gemini API   │  sandbox + sample          │
   │     │ (free tier)  │  preprocessing only        │
   │     └──────────────┘                            │
┌──▼───────────────────────┐            ┌────────────▼─────────────┐
│ Supabase project: demo   │            │ Supabase project:personal│
│ Auth: anonymous + Google │            │ Auth: Google + allowlist │
│ Postgres · private bucket│            │ Postgres · private bucket│
└──────────────────────────┘            └──────────────────────────┘
GitHub Actions: CI · hourly sandbox cleanup (demo) · keep-alive (personal) · usage report
```

One codebase is deployed twice. The environments share **no** database, storage, auth users or credentials.

## 2. Components

| Component | Responsibility | Status |
|---|---|---|
| `apps/web` | React PWA: UI, auth session (Supabase JS, auth only), API calls via TanStack Query | shell built (M1): routing, layout, theme, MSW; data/auth from M4+ |
| `apps/api` | Go REST API: authN/Z, validation, business rules, uploads, job worker | planned (M2) |
| `api/openapi.yaml` | API contract; TS types are generated from it | planned (M2) |
| `db/migrations` | SQL schema (goose) | planned (M3) |
| Supabase | Postgres, Auth (Google, anonymous), private Storage | planned (M3/M4) |
| Gemini | Document understanding, explanations, Q&A (demo only) | planned (M11) |
| GitHub Actions | CI, scheduled maintenance | CI in M0 |

## 3. Backend layering (Go)

```
internal/http      transport: routing, middleware (auth, request-id, recover, CORS, limits), Problem Details
      │
internal/domain    business logic: products, documents, warranties, service records, assistant
      │            depends only on interfaces (ports)
      ▼
adapters           store (pgx + sqlc) · blob (Supabase Storage) · ai (gemini | mock | disabled)
                   extract (PDF text layer, patterns) · jobs (Postgres queue)
```

Rules: every store method takes `userID`; the domain never imports adapter packages; adapters are chosen in `cmd/api` (composition root), with AI providers selected by **build tag** (see §6).

## 3b. Frontend structure (M1)

```
src/
├─ main.tsx              starts MSW (dev only, never blocks rendering), creates router,
│                        wires React/React Router error hooks to reportError
├─ app/
│  ├─ router.tsx         createRoutes(mode): lazy page routes; /sandbox only in demo builds
│  ├─ providers.tsx      AppModeContext + ThemeProvider (QueryClient joins in M6)
│  ├─ app-mode.ts        useAppMode(): build env today, server capabilities from M4
│  ├─ navigation.ts      NAV_ITEMS: one source for sidebar + bottom bar
│  ├─ layouts/AppShell   sidebar ≥ md, top bar + bottom tabs < md, skip link,
│  │                     focus moves to the new page's <h1> after navigation
│  ├─ RouteErrorBoundary errors render inside the shell; raw messages never shown
│  └─ theme/             context + provider (system preference, persistence)
├─ features/<feature>/pages/   one lazily loaded chunk per page
├─ components/           EmptyState, ErrorState, PageHeader (sets document title), PageLoader, …
├─ components/ui/        shadcn/ui (Radix) primitives: owned, generated code
├─ lib/env-schema.ts     env rules: allowlist, secret-name check, strict production schema
├─ lib/env.ts            reads allowlisted VITE_* by name (dev: Zod; prod: build-validated)
├─ lib/report-error.ts   the only error logger: full in dev, error kind only in production
└─ mocks/                MSW handlers shared by browser (dev) and Node (tests)
scripts/
├─ check-bundle.mjs      inspects a production build (MSW, localhost, secrets, sandbox/Gemini)
└─ check-config-guards.sh  misconfigured production builds must fail
```

Routing uses React Router **data mode**. Pages are code-split with `lazy`. Framework code is split into `react-vendor` and `ui-vendor` chunks for long-term caching.

**Build variants** ([ADR 0012](decisions/0012-build-time-frontend-variants.md)). `vite.config.ts` validates the environment before building and defines the compile-time constant `__DEMO_BUILD__`. Demo-only code is guarded by `__DEMO_BUILD__ && mode === 'demo'` in the module that contains it, so the bundler deletes it from personal builds. CI builds both variants and inspects the actual output files.

## 4. Key flows *(planned)*

**Upload → proposal → confirmation**
1. `POST /v1/documents` (multipart) → size, magic-byte and page-count validation → original stored in a private bucket → `jobs` row.
2. The worker claims the job (`FOR UPDATE SKIP LOCKED`, with a lease) → text-layer extraction → pattern suggestions → (sandbox, after consent) one Gemini call with a JSON schema → Go validation → `document_extractions` row (`proposed`).
3. The user reviews and corrects → `POST /v1/documents/{id}/confirm` → one transaction writes `products` / `warranties`.

**Question answering (demo)**
Product ownership checked in SQL → FTS top-k chunks plus confirmed facts → Gemini with delimited, untrusted sources → citations validated in Go → answer.

## 5. Data model

See plan §4. Authoritative tables: `products`, `warranties`, `service_records`, `documents` (confirmed fields only). Proposal tables: `document_extractions`. Infrastructure: `jobs`, `ai_usage`, `instance_sessions`, `deployment_mode`.

## 6. Privacy & security boundaries

- **Personal AI constraint:** five layers (build tag, credential rejection, `AI_DISABLED` endpoints, egress allowlist, UI capabilities). See plan §3.3 and [ADR 0003](decisions/0003-ai-disabled-in-personal.md).
- **User isolation:** `user_id` filter in every query; RLS enabled with no client policies as defence in depth.
- **Untrusted documents:** no model tools, data scoped before any model call, schema-validated output, human confirmation.
- **Sandbox:** consent per document, 2 MB / 3 pages, deleted after 24 h.

## 7. Free-tier operating envelope

See plan §10. Summary: Render 750 h/month shared by both APIs (~135 h expected); Supabase 500 MB DB / 1 GB storage per project, pauses after ~7 days idle, **no backups**; Gemini Flash-Lite ~500 requests/day (not guaranteed); Cloudflare Pages 500 builds/month. No service has a payment method attached.
