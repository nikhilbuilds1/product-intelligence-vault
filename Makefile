# Developer commands. Run `make help`.
# Uses Homebrew Go side by side; the system `go` (1.20) is left untouched for other work.
SHELL := /bin/bash
GO ?= $(shell if [ -x /opt/homebrew/bin/go ]; then echo /opt/homebrew/bin/go; else command -v go; fi)
API_DIR := apps/api

.DEFAULT_GOAL := help
WEB_DIR := apps/web
.PHONY: help doctor hooks hygiene api-fmt api-fmt-check api-vet api-test \
	web-install web-dev web-dev-personal web-dev-lan web-check

help: ## List available commands
	@grep -E '^[a-zA-Z0-9_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN{FS=":.*?## "}{printf "  \033[36m%-15s\033[0m %s\n",$$1,$$2}'

doctor: ## Check the local toolchain (no services needed)
	@echo "go:   $$($(GO) version 2>/dev/null || echo 'missing')  [$(GO)]"
	@echo "node: $$($(with_node) node --version 2>/dev/null || echo 'missing')  [via nvm, .nvmrc]"
	@echo "npm:  $$(npm --version 2>/dev/null || echo 'missing')"
	@echo "git hooks: $$(git config core.hooksPath || echo 'not installed (run: make hooks)')"
	@$(GO) version | grep -Eq 'go1\.(2[7-9]|[3-9][0-9])' || { echo "✗ Go 1.27+ required. Install: brew install go (or set GO=/path/to/go)"; exit 1; }
	@echo "✓ toolchain OK"

hooks: ## Enable the pre-commit hygiene check
	@git config core.hooksPath .githooks && echo "✓ git hooks enabled (.githooks)"

hygiene: ## Check tracked files for secrets / personal documents
	@./scripts/check-repo-hygiene.sh

# Skip Go targets until the first Go package exists (M2).
HAS_GO := $(shell find $(API_DIR) -name '*.go' -print -quit 2>/dev/null)
# $(call in_api,<command>) runs a command in apps/api, or skips if there is no Go code.
in_api = if [ -z "$(HAS_GO)" ]; then echo "no Go packages yet; skipping"; else cd $(API_DIR) && $(1); fi

api-fmt: ## Format Go code
	@$(call in_api,$(GO) fmt ./...)

api-fmt-check: ## Fail if Go code is not gofmt-formatted
	@$(call in_api,out=$$($(dir $(GO))gofmt -l .); if [ -n "$$out" ]; then echo "Not formatted:"; echo "$$out"; exit 1; fi)

api-vet: ## Run go vet
	@$(call in_api,$(GO) vet ./...)

api-test: ## Run Go unit tests
	@$(call in_api,$(GO) test ./...)

# Load nvm and switch to the Node version in .nvmrc, in whatever shell `make`
# runs (bash or zsh). Your shell config and default Node are left untouched.
# --use-system-ca makes Node trust the macOS Keychain (corporate TLS inspection).
with_node = export NVM_DIR="$${NVM_DIR:-$$HOME/.nvm}"; . "$$NVM_DIR/nvm.sh" && nvm use >/dev/null && export NODE_OPTIONS=--use-system-ca &&

web-install: ## Install frontend dependencies (exact lockfile versions)
	@$(with_node) cd $(WEB_DIR) && npm ci

web-dev: ## Run the frontend (demo mode) at http://localhost:5173
	@$(with_node) cd $(WEB_DIR) && npm run dev

web-dev-personal: ## Run the frontend in personal mode at http://localhost:5173
	@$(with_node) cd $(WEB_DIR) && VITE_APP_MODE=personal npm run dev

web-dev-lan: ## Serve the frontend to your LAN for phone testing (TRUSTED networks only)
	@echo "⚠  This exposes the dev server, including your source code, to every device on this network."
	@echo "   Use it only on a trusted home network. Never on office, VPN, hotel or public Wi-Fi."
	@echo "   Phones load http://<LAN-IP>:5173, which browsers do not treat as a secure context:"
	@echo "   service workers are unavailable there, so MSW mocks are OFF (the console explains why)."
	@echo "   Press Ctrl+C to stop. Use 'make web-dev' for localhost-only."
	@$(with_node) cd $(WEB_DIR) && npm run dev -- --host

# Placeholder API URL for local production builds (deployments set their own).
WEB_CHECK_API_URL := https://api.example.invalid

web-check: ## Run all frontend checks, build demo + personal and inspect both (same as CI)
	@$(with_node) cd $(WEB_DIR) && npm run format:check && npm run lint && npm run typecheck && npm test && \
	./scripts/check-config-guards.sh && \
	for mode in demo personal; do \
	  echo "▶ $$mode production build"; \
	  VITE_APP_MODE=$$mode VITE_API_URL=$(WEB_CHECK_API_URL) npx vite build --outDir dist/$$mode --emptyOutDir --logLevel warn && \
	  node scripts/check-bundle.mjs dist/$$mode $$mode $(WEB_CHECK_API_URL) || exit 1; \
	done && \
	! node scripts/check-bundle.mjs dist/demo personal >/dev/null 2>&1 && \
	echo "✓ checker rejects the demo bundle under personal rules"
