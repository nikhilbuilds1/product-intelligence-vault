# Product Intelligence Vault

Upload any document about a product you own: invoice, warranty card, manual, extended-warranty certificate, service report. The app identifies it, explains it in plain language, extracts the important details, tracks your warranties, and answers questions with citations to the exact source text.

> **Status:** early development (Phase 2 · M0). Not production software. See the [feature checklist](docs/feature-checklist.md) for progress.

## Why it's interesting (engineering)

- **AI proposes, humans confirm.** AI output is a *proposal* with quoted evidence and page numbers. It's validated in code and written to authoritative records only after the user reviews it.
- **Privacy by architecture.** Two fully isolated deployments of one codebase. In the personal vault, AI is impossible, not merely switched off: the AI client isn't compiled into that binary, AI credentials are rejected at startup, and outbound traffic to AI hosts is blocked.
- **Grounded answers.** Retrieval over Postgres full-text search, with citations validated in code. Answers can only cite sources the user actually owns.
- **₹0 to run.** Built entirely on card-less free tiers, with quotas, caching and precomputed demo data to stay within them.

## Two environments

| | Personal vault | Public demo |
|---|---|---|
| Purpose | Real products and documents | Showcase and beta testing |
| Sign-in | Google, allowlisted email only | Anonymous per-visitor account, or Google |
| AI | **Disabled (hard constraint)** | Precomputed on fictional samples; live AI only in a separate, consent-gated **AI sandbox** |
| Data | Private Supabase project | Separate Supabase project; demo accounts expire after 7 days, sandbox files after 24 hours |

**Do not upload personal or confidential documents to the public demo.** The demo's AI sandbox uses Google's free Gemini API. Under its terms, Google may store submitted content and human reviewers may read it.

## Architecture

```
React PWA (Cloudflare Pages) ──JWT──▶ Go API + job worker (Render) ──▶ Supabase (Postgres · Auth · Storage)
                                              │ demo only
                                              ▼
                                        Gemini API (free tier)
```

Details: [architecture](docs/architecture.md) · [API](docs/api.md) · [decisions (ADRs)](docs/decisions/) · [Phase 1 proposal](docs/phase-1-discovery.md)

## Tech stack

**Frontend:** React, TypeScript (strict), Vite, Tailwind CSS, shadcn/ui, React Router, TanStack Query, React Hook Form, Zod, PWA
**Backend:** Go (stdlib HTTP, pgx, sqlc, goose), PostgreSQL full-text search, Postgres-backed job queue
**Platform:** Supabase (Auth, Postgres, Storage), Cloudflare Pages, Render, GitHub Actions
**AI:** Gemini (free tier, demo only) behind a provider interface with `mock` and `disabled` implementations

## Getting started

Development needs only Go, Node and a browser. No Docker, local database, local LLM or OCR engine.

```bash
make doctor   # check toolchain
make hooks    # enable the pre-commit hygiene check
```

See [docs/development.md](docs/development.md) for full instructions and [docs/environments.md](docs/environments.md) for configuration.

## Limitations

- Free-tier hosting: the backend sleeps when idle (~1 minute to wake), and the database pauses after a week of inactivity.
- **Supabase Free has no automatic backups.** Use the built-in export, and keep your own copies of important documents.
- No production-grade security, reliability or uptime is claimed.

Full list: [docs/known-limitations.md](docs/known-limitations.md)
