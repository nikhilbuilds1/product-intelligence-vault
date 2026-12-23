# CLAUDE.md: project conventions

Conventions for Claude Code and any contributor. Read before making changes.

## Project
Product Intelligence Vault: AI-assisted personal product and document management. The approved plan is in `docs/phase-1-discovery.md` (v3). Progress is tracked in `docs/feature-checklist.md`; work milestone by milestone and don't skip phases.

## Hard constraints (never violate)
1. **₹0 spend.** Never suggest adding a payment method to any service (Render bills bandwidth overage only with a card on file; Gemini bills only when a billing account is attached). No paid APIs, observability, analytics or email.
2. **Lightweight Mac.** This is the owner's full-time work machine. Never require Docker, local Postgres/Supabase, Ollama/local LLMs, Tesseract/OCR engines, or always-on background processes. Allowed: VS Code, Vite dev server, `go run`, on-demand CLIs.
3. **AI is disabled in the personal environment.** No AI credentials, no AI provider code in the `personal` build, AI endpoints return `403` with `code: "AI_DISABLED"`, and egress to AI hosts is blocked. Any change touching `internal/ai`, config, or outbound HTTP must keep the tests in plan §3.3 passing.
4. **AI never writes authoritative records.** AI → structured proposal → backend validation → user confirmation → write.
5. **Uploaded document content is untrusted data.** Never let it influence instructions; delimit it in prompts; models get no tools and only the current user's data.
6. **Simplicity rule.** Postgres FTS + one structured-extraction call per document. No vector DBs, embeddings, agents or orchestration frameworks without eval evidence and an ADR.

## Secrets & personal data (public repository)
- Never commit `.env` files (only `.env.example` with empty values), keys, tokens, real documents, or exports.
- Documents and images are allowed only in `samples/`, `evals/` and web asset folders, and must be **fictional** (invented brands, people and addresses).
- `scripts/check-repo-hygiene.sh` runs as a pre-commit hook (`make hooks`) and in CI, alongside gitleaks.
- Never log document text, extracted fields, JWTs, signed URLs or keys.

## Toolchain
- **Go:** use `/opt/homebrew/bin/go` (1.27+). The system `go` on PATH is 1.20 and is used for other work; **do not change it or PATH**. The Makefile's `GO` variable already points at the right binary.
- **Node:** 26 LTS via nvm (`nvm use`; see `.nvmrc`). Homebrew Node 25 is EOL and rejected by some deps; don't change the system default.
- **Corporate network:** npm may fail with `SELF_SIGNED_CERT_IN_CHAIN`; prefix npm/npx with `NODE_OPTIONS=--use-system-ca`.
- **Frontend checks:** `make web-check` (or in `apps/web`: `npm run format:check && npm run lint && npm run typecheck && npm test && npm run build`). The `make web-*` targets load nvm themselves, because the owner's VS Code terminal is bash and nvm is only loaded in zsh.
- Common commands: `make help`, `make doctor`, `make hygiene`, `make api-test`, `make web-install`, `make web-dev`, `make web-dev-personal`, `make web-check`.

## Repository layout
```
apps/web/        React PWA (feature-based folders: app/, features/*, components/, lib/, mocks/)
apps/api/        Go API: cmd/{api,migrate,cleanup,preprocess,eval}, internal/{http,domain,store,jobs,ai,extract,blob,warranty,config}
api/openapi.yaml API contract (source of truth for TS types)
db/migrations/   SQL migrations (goose, embedded in Go)
samples/ evals/  fictional documents only
docs/            architecture, API, ADRs, checklists, limitations
```

## Coding conventions
**Go**
- Layers: `http` (transport) → `domain` (business logic, no I/O libraries) → `store`/`ai`/`blob` (adapters behind interfaces).
- Every repository method takes `userID` and filters by it. Another user's resource → `404`, never `403`.
- Errors are RFC 9457 Problem Details with a stable `code` extension (see `docs/api.md`).
- `context` with timeouts on all external calls; `log/slog` structured logging.
- Table-driven tests; integration tests run in CI against a Postgres service container.

**TypeScript / React**
- `strict` on; no `any` (use `unknown` + narrowing). API types are generated from OpenAPI; validate untrusted runtime data with Zod.
- Feature folders own their `api.ts`, `hooks.ts`, `schemas.ts`, `components/`, `pages/`; features don't import each other's internals.
- Server state lives in TanStack Query (query-key factories per feature); local UI state stays in components. No global store unless justified.
- Accessible by default: semantic elements, labels, keyboard support, visible focus.
- Mobile-first layouts (360 px minimum).
- **Build variants (ADR 0012):**
  - Guard demo-only code with `__DEMO_BUILD__ && mode === 'demo'` in the module that contains it, so personal bundles don't include it. Add new demo-only wording to `PERSONAL_ONLY` in `scripts/check-bundle.mjs`.
  - New `VITE_*` variables go in `ALLOWED_ENV_VARS` (`src/lib/env-schema.ts`) and `src/vite-env.d.ts`. Never secrets; don't weaken the secret-name rule.
  - Read env by name (`import.meta.env.VITE_X`), never the whole object.
- **Errors:** log only through `reportError` (`src/lib/report-error.ts`); never `console.error(error)` directly.

**SQL**
- Migrations are append-only and backward-compatible (expand → migrate → contract), because development shares the demo database.
- `user_id` + RLS enabled on every user-owned table; no Data API grants.

## Working style (owner is learning React, TypeScript and AI engineering)
For every feature:
1. Explain the engineering problem, the proposed solution, the relevant React/TS concepts and AI concepts.
2. Implement incrementally in small, reviewable steps; explain important decisions.
3. Write tests.
4. Give commands to run and verify.
5. List common failure scenarios.
6. Update `docs/feature-checklist.md`, `docs/learning-checklist.md`, and architecture/API/limitations docs as needed.

Before a large architectural change, explain why and add an ADR in `docs/decisions/`. Re-verify free-tier limits (with the date) before any deployment milestone.

## Git
- Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, `ci:`, `test:`, `refactor:`), small and meaningful.
- M0 was committed directly on `main` to bootstrap the repo. From M1 on: one branch per milestone (e.g. `feat/m1-frontend-shell`) → PR → CI green → merge.
- Commit in small steps while working on an approved milestone. Push or create remote repos/PRs only when the owner asks. Never force-push `main`.
