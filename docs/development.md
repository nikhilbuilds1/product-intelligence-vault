# Development guide

## Principles
- **Your Mac stays light.** You need Go, Node, git and a browser. No Docker, local database, local LLM, OCR engine or background service.
- **Frontend first with mocks.** Most UI work runs against MSW (an in-browser mock API), so no Go server or network is needed.
- **Heavy tests run in CI.** Integration tests (Postgres) and Playwright E2E run on GitHub's runners.

## Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Go | 1.27+ | Installed via Homebrew at `/opt/homebrew/bin/go`. The system `go` (1.20 at `/usr/local/go`) is **left untouched** for other work; the Makefile uses the Homebrew binary automatically. |
| Node | 26 LTS (`.nvmrc`) | 25.x also works for development |
| git | any recent | |
| gh (optional) | | GitHub CLI for PRs |

Not needed: Docker, Supabase CLI, Postgres, Ollama, Tesseract.

### Using Go 1.27 without changing your system Go
- **Terminal:** use `make …` targets, or call `/opt/homebrew/bin/go` directly. Optionally, for one terminal session only: `export PATH=/opt/homebrew/bin:$PATH`.
- **VS Code:** add to `.vscode/settings.json` (git-ignored, per machine):
  ```json
  { "go.alternateTools": { "go": "/opt/homebrew/bin/go" } }
  ```

## First-time setup
```bash
git clone <repo-url> && cd product-intelligence-vault
make hooks     # pre-commit hygiene check
make doctor    # verify toolchain
```

## Daily commands
| Command | What it does | Available from |
|---|---|---|
| `make help` | list commands | M0 |
| `make hygiene` | scan tracked files for secrets/personal docs | M0 |
| `make api-test` / `api-vet` / `api-fmt` | Go checks | M0 (code from M2) |
| `npm run dev` (in `apps/web`) | Vite dev server with MSW | M1 |
| `make api-run` | run the Go API against the demo DB with the mock AI | M2 |

This table grows with each milestone.

## Configuration
Copy `apps/api/.env.example` → `apps/api/.env` and `apps/web/.env.example` → `apps/web/.env.local`. Use **demo/dev values only** locally. See [environments.md](environments.md).

## Git workflow
- **Conventional Commits:** `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`, `ci:`. Small and meaningful: one logical change per commit.
- **Branches:** `main` is always green. From M1, work on `feat/mN-short-name` → open a PR → CI passes → squash or rebase merge.
- **Before pushing:** `make hygiene`. CI also runs it, plus gitleaks.

## Testing
| Kind | Where | Command |
|---|---|---|
| Go unit | Mac + CI | `make api-test` |
| Frontend unit/component | Mac + CI | `npm test` (from M1) |
| Go integration (Postgres) | CI | runs automatically on PRs |
| E2E (Playwright) | CI | runs automatically on PRs (from M18) |

## Troubleshooting
- **`go.mod requires go >= 1.27`:** you're using the system Go 1.20. Use `make` or `/opt/homebrew/bin/go`.
- **Pre-commit blocks a commit:** read the listed reason. Move fictional documents to `samples/`; never commit `.env` files.
- **API slow on first request (deployed):** Render free tier is waking up (~1 min).
