#!/usr/bin/env bash
# Prove that misconfigured production builds FAIL, and fail for the right reason.
# Each case runs `vite build` with a clean environment (only the variables shown)
# and expects a non-zero exit plus a specific message. Runs in CI and `make web-check`.
# Validation happens while Vite loads its config, so each case takes ~1 second.
set -euo pipefail
cd "$(dirname "$0")/.."

GOOD_URL=https://api.example.invalid
out_dir=$(mktemp -d)
trap 'rm -rf "$out_dir"' EXIT
failures=0

expect_failure() {
  local description=$1 message=$2
  shift 2
  local output
  if output=$(env -i PATH="$PATH" HOME="$HOME" "$@" npx vite build --outDir "$out_dir" --emptyOutDir 2>&1); then
    echo "✗ $description: build SUCCEEDED but must fail"
    failures=$((failures + 1))
  elif ! grep -q -- "$message" <<<"$output"; then
    echo "✗ $description: failed, but without the expected message \"$message\":"
    echo "$output" | tail -5
    failures=$((failures + 1))
  else
    echo "✓ $description"
  fi
}

expect_failure "missing VITE_APP_MODE" "VITE_APP_MODE: is required" \
  VITE_API_URL=$GOOD_URL
expect_failure "missing VITE_API_URL" "VITE_API_URL: is required" \
  VITE_APP_MODE=personal
expect_failure "invalid VITE_APP_MODE" 'must be "demo" or "personal"' \
  VITE_APP_MODE=prod VITE_API_URL=$GOOD_URL
expect_failure "http API URL" "must be an https:// URL" \
  VITE_APP_MODE=personal VITE_API_URL=http://api.example.invalid
expect_failure "localhost API URL" "must not point at localhost" \
  VITE_APP_MODE=personal VITE_API_URL=https://localhost:8080
expect_failure "unknown VITE_* variable" "VITE_FEATURE_X: unknown variable" \
  VITE_APP_MODE=personal VITE_API_URL=$GOOD_URL VITE_FEATURE_X=1
expect_failure "secret-looking variable" "VITE_GEMINI_API_KEY: looks like a secret" \
  VITE_APP_MODE=demo VITE_API_URL=$GOOD_URL VITE_GEMINI_API_KEY=x

if [ "$failures" -gt 0 ]; then
  echo "$failures config guard(s) failed"
  exit 1
fi
echo "All config guards hold."
