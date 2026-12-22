# Developer commands. Run `make help`.
# Uses Homebrew Go side by side; the system `go` (1.20) is left untouched for other work.
SHELL := /bin/bash
GO ?= $(shell if [ -x /opt/homebrew/bin/go ]; then echo /opt/homebrew/bin/go; else command -v go; fi)
API_DIR := apps/api

.DEFAULT_GOAL := help
.PHONY: help doctor hooks hygiene api-fmt api-fmt-check api-vet api-test

help: ## List available commands
	@grep -E '^[a-zA-Z0-9_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN{FS=":.*?## "}{printf "  \033[36m%-15s\033[0m %s\n",$$1,$$2}'

doctor: ## Check the local toolchain (no services needed)
	@echo "go:   $$($(GO) version 2>/dev/null || echo 'missing')  [$(GO)]"
	@echo "node: $$(node --version 2>/dev/null || echo 'missing')"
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
