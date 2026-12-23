# Development guide

## Principles
- **Your Mac stays light.** You need Go, Node, git and a browser. No Docker, local database, local LLM, OCR engine or background service.
- **Frontend first with mocks.** Most UI work runs against MSW (an in-browser mock API), so no Go server or network is needed.
- **Heavy tests run in CI.** Integration tests (Postgres) and Playwright E2E run on GitHub's runners.

## Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Go | 1.27+ | Installed via Homebrew at `/opt/homebrew/bin/go`. The system `go` (1.20 at `/usr/local/go`) is **left untouched** for other work; the Makefile uses the Homebrew binary automatically. |
| Node | 26 LTS (`.nvmrc`) | Installed with **nvm**, side by side. Homebrew Node 25 is end-of-life and some dependencies (jsdom) refuse it. Run `nvm use` in the repo to switch. Your default Node is unchanged. |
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
| `make web-install` | install frontend dependencies (`npm ci`) | M1 ✓ |
| `make web-dev` / `make web-dev-personal` | Vite dev server with MSW (demo / personal UI) | M1 ✓ |
| `make web-check` | all frontend checks (same as CI) | M1 ✓ |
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

## Frontend (apps/web)
**Easiest: run from the repo root, in any shell (bash or zsh):**
```bash
make web-install        # once, and after package-lock.json changes
make web-dev            # http://localhost:5173 (demo UI), this Mac only, Ctrl+C to stop
make web-dev-personal   # same, personal-environment UI
make web-check          # format, lint, typecheck, test, config guards,
                        # demo + personal production builds, bundle inspection (= CI)
```
The `web-*` targets load nvm, switch to the Node version in `.nvmrc` and set `NODE_OPTIONS=--use-system-ca`, all inside the command. Your shell config and default Node are left alone.

**Testing on a phone: `make web-dev-lan` (trusted networks only).**
- It runs the dev server with `--host`, so every device on the network can reach it, including your source code. Use it only on a trusted home network, never on office, VPN, hotel or public Wi-Fi.
- The phone opens `http://<your-LAN-IP>:5173`. Browsers don't treat a plain-http LAN address as a secure context, so service workers, and therefore MSW mocks, are unavailable there. The app still renders and the console explains why mocks are off.
- Testing with mocks or PWA features on a phone needs HTTPS, which is a later milestone.

**Production builds need explicit configuration.** `vite build` fails unless `VITE_APP_MODE` and an `https://` `VITE_API_URL` are set ([environments.md](environments.md#frontend-variables-appswebenvexample)). `make web-check` uses the placeholder `https://api.example.invalid`.

**Adding a shadcn/ui component:** `cd apps/web && npx shadcn@4.24.1 add <name>`. The CLI isn't a project dependency. If the component uses a variant or utility that isn't in `src/index.css` yet, copy it from the CLI's `dist/tailwind.css`.

**Manual (zsh, or a bash where nvm is loaded):**
```bash
nvm use                 # Node 26 from .nvmrc (once per terminal)
cd apps/web
npm ci                  # install exact versions from package-lock.json
npm run dev             # http://localhost:5173 with MSW mocks, no backend needed
npm test                # Vitest (jsdom)
npm run lint            # ESLint (type-aware + React hooks + a11y)
npm run typecheck       # tsc -b
npm run format          # Prettier (+ Tailwind class sorting)
VITE_APP_MODE=personal VITE_API_URL=https://api.example.invalid npm run build   # → dist/
node scripts/check-bundle.mjs dist personal   # inspect what users would download
```
To preview the personal-environment UI: `VITE_APP_MODE=personal npm run dev`.

## Troubleshooting
- **`bash: nvm: command not found`:** nvm is a shell function loaded from `~/.zshrc`, so a bash terminal (e.g. VS Code's default here) doesn't have it. Use the `make web-*` targets, or load it for the current terminal only: `export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"`.
- **`Invalid frontend configuration (production)`:** the build lists every missing or invalid `VITE_*` variable. Set them (see above), or remove an unknown or secret-looking `VITE_*` variable from your shell or `.env.local`.
- **Blank page on a phone:** use `make web-dev-lan`, and read the browser console. Mocks are off over plain-http LAN addresses (see above).
- **`ENOENT ... product-intelligence-vault/package.json`:** you ran `npm` from the repo root. The frontend lives in `apps/web` (or use `make web-dev`).
- **npm fails with `SELF_SIGNED_CERT_IN_CHAIN` on a corporate network:** the network inspects TLS and Node doesn't trust its root certificate. Run the command with `NODE_OPTIONS=--use-system-ca` (Node reads the macOS Keychain). This is per command, with no global change.
- **`go.mod requires go >= 1.27`:** you're using the system Go 1.20. Use `make` or `/opt/homebrew/bin/go`.
- **Pre-commit blocks a commit:** read the listed reason. Move fictional documents to `samples/`; never commit `.env` files.
- **API slow on first request (deployed):** Render free tier is waking up (~1 min).
