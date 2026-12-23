# Environments & configuration

## Environment matrix

| Env | Frontend | API | Supabase | AI | Data |
|---|---|---|---|---|---|
| Frontend-only dev | Vite on Mac, `VITE_API_MOCKING=msw` | none (MSW in browser) | none | none | fixtures |
| Full-stack dev | Vite on Mac | `go run` on Mac | **demo** project | `mock` (default) or `gemini` | fictional |
| CI | build | `go test` | Postgres service container | `mock` | fixtures |
| Demo | Cloudflare Pages `piv-demo` | Render `api-demo` | project #1 `piv-demo` | `gemini` | fictional only |
| Personal | Cloudflare Pages `piv-personal` | Render `api-personal` (`-tags personal`) | project #2 `piv-personal` | `disabled` | real |

**Local development never connects to the personal project.**

## API variables (`apps/api/.env.example`)

| Variable | Demo | Personal | Dev | Notes |
|---|---|---|---|---|
| `APP_MODE` | `demo` | `personal` | `demo` | must match DB `deployment_mode` |
| `APP_ENV` | `production` | `production` | `development` | |
| `PORT` | set by Render | set by Render | `8080` | |
| `DATABASE_URL` | secret | secret | demo DB | Supabase **session pooler** URL (IPv4) |
| `SUPABASE_URL` | ✓ | ✓ | demo | JWKS and issuer derived from it |
| `SUPABASE_SECRET_KEY` | secret | secret | demo | server-only; Storage API |
| `STORAGE_BUCKET` | `documents` | `documents` | `documents` | private bucket |
| `CORS_ALLOWED_ORIGINS` | demo Pages URL | personal Pages URL | `http://localhost:5173` | |
| `ALLOWED_EMAILS` | optional | **required** | optional | |
| `OPS_TOKEN` | secret | secret | any | `/v1/admin/usage` |
| `AI_PROVIDER` | `gemini` | **`disabled`** | `mock` | personal: anything else → boot refused |
| `GEMINI_API_KEY` | secret | **must be absent** | optional | key from a project with **no billing account** |
| `GEMINI_MODEL` | ✓ | absent | optional | chosen in M11 |
| `AI_GLOBAL_DAILY_LIMIT` / `AI_USER_DAILY_LIMIT` | 400 / 10 | n/a | any | below Google's quota |
| `UPLOAD_MAX_BYTES` / `UPLOAD_MAX_PAGES` | 10 MB / 30 | 10 MB / 30 | same | |
| `SANDBOX_*` | 2 MB / 3 pages / 24 h / 3 per day | n/a | same | |

**Personal mode rejects at startup** any of: `GEMINI_API_KEY`, `GOOGLE_API_KEY`, `GOOGLE_GENAI_*`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `MISTRAL_API_KEY`, `COHERE_API_KEY`, or any other `*_API_KEY` (plan §3.3).

## Frontend variables (`apps/web/.env.example`)

All `VITE_*` values are **public** (bundled into JavaScript). Only publishable values belong here.

Rules, enforced when Vite loads its config ([ADR 0012](decisions/0012-build-time-frontend-variants.md), `src/lib/env-schema.ts`):
- **Allowlist:** only names in `ALLOWED_ENV_VARS` are accepted. Any other `VITE_*` name fails the dev server and the build.
- **Secret-looking names** (containing `KEY`, `SECRET`, `TOKEN` or `PASSWORD`) are always rejected, even with an empty value.
- **Production builds** (`vite build`) require `VITE_APP_MODE` and an `https://`, non-localhost `VITE_API_URL`. There are no production defaults. Development defaults to `demo`, MSW mocks and `http://localhost:8080`.
- Set the variables for **both** the Production and Preview environments of each Cloudflare Pages project. A missing variable fails the build, so a forgotten Preview value shows up as a failed deploy, not a wrong app.

| Variable | Demo | Personal | Status |
|---|---|---|---|
| `VITE_APP_MODE` | `demo` | `personal` | M1 ✓ (required in production) |
| `VITE_API_URL` | api-demo URL | api-personal URL | M1 ✓ (required, https) |
| `VITE_API_MOCKING` | unset | unset | M1 ✓ (ignored in production) |
| `VITE_SUPABASE_URL` / Supabase publishable key | demo project | personal project | M4: naming decision pending (see feature checklist) |
| Turnstile site key | ✓ | empty | M4: naming decision pending |

## GitHub Actions secrets (added in M12/M19)

| Secret | Used by | Scope |
|---|---|---|
| `DEMO_DATABASE_URL` | hourly sandbox cleanup | demo only |
| `DEMO_SUPABASE_URL`, `DEMO_SUPABASE_SECRET_KEY` | sandbox cleanup (Storage API) | demo only |
| `DEMO_API_URL`, `DEMO_OPS_TOKEN` | weekly usage report | demo only |
| `PERSONAL_API_URL` | keep-alive ping to `/readyz` | URL only, no credentials |

**No personal-environment credentials are ever stored in GitHub.**

## Secrets policy

1. Real values exist only in Render, Cloudflare Pages and GitHub Actions secrets, plus your local git-ignored `.env` files (demo/dev values only).
2. `.env.example` files contain names and safe defaults, never values.
3. Defences: `.gitignore` → pre-commit hygiene check (`make hooks`) → CI hygiene check + gitleaks → GitHub push protection (enable when creating the repo).
4. If a secret leaks: **rotate it first** (Supabase / Google AI Studio dashboards), then remove it from history. Assume anything pushed to a public repo has been copied.

## Billing guardrails (₹0)

| Service | Guardrail |
|---|---|
| Render | **Never add a payment method.** Without one, exceeding hours or bandwidth suspends services instead of billing. |
| Gemini | The API key's Google Cloud project must have **no billing account**. Attaching billing converts usage to paid. |
| Supabase | Free organisation, no card; quotas → restrictions, not charges. |
| Cloudflare | Free plan; don't enable Workers Paid. |
