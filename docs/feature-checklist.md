# Feature completion checklist

Tick items only when implemented **and** tested. Milestones follow plan §13.

## Phase 1: Discovery ✅
- [x] Requirements, architecture, schema, API, AI strategy, free-tier verification (`phase-1-discovery.md` v3, approved 22 Dec 2026)

## Phase 2: Foundation
### M0 Setup
- [x] Go 1.27 installed side by side (system Go untouched)
- [x] Repository hygiene: `.gitignore`, pre-commit check, gitleaks in CI
- [x] README, CLAUDE.md
- [x] Architecture, API, ADRs, learning/feature checklists, limitations
- [x] Environment templates (`.env.example`) and `docs/environments.md`
- [x] Development guide and Makefile
- [x] GitHub Actions CI workflow (validated with actionlint)
- [x] Public GitHub repo with secret scanning, push protection, Dependabot alerts, dependency graph
- [x] First CI run green on GitHub

### M1 Frontend shell
- [x] Vite + React + strict TS, ESLint (type-aware, hooks, a11y), Prettier, Vitest
- [x] Tailwind + shadcn/ui, design tokens, dark mode (light/dark/system, persisted, no flash)
- [x] Router, lazy routes, responsive AppShell (sidebar / bottom nav), route error boundaries, 404
- [x] EmptyState, PageHeader, ErrorState, PageLoader, PrivacyBanner; MSW wired (dev + tests)
- [x] Environment-aware UI: AI Sandbox route/nav only in demo; privacy banner per mode
- [x] Review fixes ([ADR 0012](decisions/0012-build-time-frontend-variants.md)):
  - production builds require `VITE_APP_MODE` + https `VITE_API_URL`; env allowlist, secret-like names rejected
  - demo-only sandbox code stripped from personal bundles (`__DEMO_BUILD__`)
  - CI builds and inspects both bundles; misconfigured builds must fail
  - MSW failure can't block rendering; `make web-dev` localhost-only, `make web-dev-lan` opt-in
  - page titles + focus on navigation
  - no raw errors in production logs (React, React Router and boundaries via `reportError`)
  - app-mode provider required; pre-paint theme script matches ThemeProvider; shadcn CLI dependency removed

**Deferred from the M1 review** (tracked, not forgotten):
- [ ] M3 `color-scheme` follows the explicit theme choice (native controls/scrollbars)
- [ ] M4 theme sync across tabs (`storage` event)
- [ ] M5 CSP hash for the inline theme script when `_headers` adds a CSP (deploy milestone)
- [ ] M6 44 px touch targets on touch layouts (mobile theme toggle, small buttons, sidebar links)
- [ ] M7 left/right/top safe-area insets, or drop `viewport-fit=cover` until the PWA milestone
- [ ] M8 → moved to **M4** as a security requirement (below)
- [ ] M10 `engines` range matches jsdom (`^22.22.2 || ^24.15.0 || >=26`)
- [ ] M11 pin full Node version, pin Actions to SHAs, add `dependabot.yml` version updates
- [ ] M12 coverage threshold once there is feature code; ThemeToggle dropdown test
- [ ] M14 third-party notices file (Geist font, OFL-1.1)

### M2 Go API skeleton
- [ ] Config loading + validation
- [ ] **AI-disabled hard constraint**: build tags, credential rejection, egress guard, tests
- [ ] slog, middleware, `/healthz`, `/readyz`, Problem Details with `code`
- [ ] OpenAPI v0 + generated TS types
- [ ] Hello-world deploy to Render (no card)

### M3 Database
- [ ] Two Supabase projects (Mumbai), private buckets
- [ ] goose migrations, `deployment_mode` check, sqlc
- [ ] CI Postgres integration harness

### M4 Auth
- [ ] Google sign-in, anonymous demo sign-in + Turnstile
- [ ] JWT verification (JWKS), allowlist, `/v1/me` capabilities
- [ ] RequireAuth, isolation test scaffold
- [ ] **Security requirement (review M8): the server, not the build, decides the mode.**
  The UI takes AI availability and the privacy banner from `/v1/me` capabilities. If the
  server's mode disagrees with the build's `VITE_APP_MODE` (e.g. a personal build pointed at
  api-demo), the UI blocks uploads and shows a configuration error. It must never promise
  "AI is off" based on the build flag alone. Tests cover the mismatch in both directions.
- [ ] **Decision needed:** `VITE_SUPABASE_PUBLISHABLE_KEY` and `VITE_TURNSTILE_SITE_KEY` are
  public by design but contain `KEY`, which the env allowlist rejects. Decide via an ADR:
  either an explicit exception list that also validates the value format (`sb_publishable_…`,
  rejecting `sb_secret_…`), or different variable names. Don't weaken the general rule.

## Phase 3: Products
- [ ] M5 Product API + tests
- [ ] M6 Products UI (list, search, form, detail)
- [ ] M7 Dashboard, empty states, server-waking UX

## Phase 4: Document intelligence
- [ ] M8 Upload, validation, storage, signed-URL download, camera capture, compression
- [ ] M9 Job queue with leases, text-layer extraction, chunking, status polling
- [ ] M10 Pattern extractor, review & confirm flow
- [ ] M11 Gemini spike, AI provider layer, quotas, classify + extract + validate, eval set v1
- [ ] M12 AI sandbox (consent, limits, 24 h expiry, hourly cleanup), product matching
- [ ] M13 Explanations, sample preprocessing
- [ ] M14 Warranty engine + overview, service history

## Phase 5: Assistant
- [ ] M15 FTS retrieval + retrieval evals
- [ ] M16 Q&A with validated citations
- [ ] M17 Policy-URL ingestion (SSRF-guarded)

## Phase 6: Quality
- [ ] M18 Export + restore + round-trip tests, delete-my-data, a11y, Playwright, PWA, phone testing

## Phase 7: Beta
- [ ] M19 Production config, keep-alive, demo seeding, privacy notices, feedback, usage monitoring
- [ ] M20 Testers invited, feedback triaged, case study written
