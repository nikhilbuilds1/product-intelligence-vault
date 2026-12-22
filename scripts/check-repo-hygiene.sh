#!/usr/bin/env bash
# Blocks secrets, credentials and personal documents from entering the public repo.
#
#   scripts/check-repo-hygiene.sh            check all tracked files (CI)
#   scripts/check-repo-hygiene.sh --staged   check only staged files (pre-commit hook)
#
# This is a cheap filename/size/content-pattern check. gitleaks in CI is the
# second line of defence for secrets hidden inside otherwise-allowed files.
set -euo pipefail

MAX_BYTES=$((5 * 1024 * 1024))

# Directories where (fictional) documents and images are allowed.
ALLOWED_DOC_DIRS='^(samples|evals|apps/web/public|apps/web/src/assets|docs/images)/'

if [[ "${1:-}" == "--staged" ]]; then
  files=$(git diff --cached --name-only --diff-filter=ACMR)
else
  files=$(git ls-files)
fi

fail=0
report() { echo "  ✗ $1: $2"; fail=1; }

while IFS= read -r f; do
  [[ -z "$f" || ! -f "$f" ]] && continue
  base=$(basename "$f")

  # 1. Environment files (only .env.example is allowed)
  if [[ "$base" =~ ^\.env($|\.) && "$base" != ".env.example" ]]; then
    report "$f" "environment file (only .env.example may be committed)"
  fi

  # 2. Keys and credential files
  if [[ "$base" =~ \.(pem|key|p12|pfx|keystore)$ || "$base" =~ ^id_(rsa|ed25519|ecdsa) \
        || "$base" =~ ^(credentials|service-account|gcloud).*\.json$ ]]; then
    report "$f" "credential/key file"
  fi

  # 3. Personal-data directories
  if [[ "$f" =~ (^|/)(personal|private|uploads|exports)/ || "$base" =~ ^piv-export-.*\.zip$ ]]; then
    report "$f" "personal data path"
  fi

  # 4. Documents/images outside the fictional-sample directories
  shopt -s nocasematch
  if [[ "$base" =~ \.(pdf|jpe?g|png|heic|heif|webp|tiff?)$ && ! "$f" =~ $ALLOWED_DOC_DIRS ]]; then
    report "$f" "document/image outside samples/, evals/ or web assets"
  fi
  shopt -u nocasematch

  # 5. Large files
  size=$(wc -c <"$f" | tr -d ' ')
  if (( size > MAX_BYTES )); then
    report "$f" "larger than 5 MB ($size bytes)"
  fi

  # 6. Obvious secret values in text files (skip binaries and this script)
  if [[ "$f" != "scripts/check-repo-hygiene.sh" ]] && grep -Iq . "$f" 2>/dev/null; then
    if grep -EIq 'AIza[0-9A-Za-z_-]{35}|sb_secret_[0-9A-Za-z_-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|eyJhbGciOi[0-9A-Za-z_-]{20,}\.[0-9A-Za-z_-]{20,}' "$f"; then
      report "$f" "looks like it contains a secret (Google API key, Supabase secret key, private key or JWT)"
    fi
  fi
done <<<"$files"

if (( fail )); then
  echo
  echo "Repository hygiene check failed. Remove or move the files above (see CLAUDE.md → Secrets & personal data)."
  exit 1
fi
echo "Repository hygiene check passed."
