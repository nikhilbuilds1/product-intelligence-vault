# 0003. AI disabled in the personal environment as a hard, layered constraint

- **Status:** Accepted
- **Date:** 2026-12-22

## Context
Personal documents contain names, addresses, phone numbers and serial numbers. The only zero-cost hosted AI available (Gemini free tier) may retain and human-review content. A configuration flag alone could be flipped by mistake.

## Decision
Enforce "no AI" in five independent layers:
1. **Compile time:** `-tags personal` builds link only the `disabled` provider; the Gemini package isn't in the binary. CI checks `go list -deps`.
2. **Startup:** refuse to boot if `AI_PROVIDER` ≠ `disabled` or if any AI-looking credential variable exists.
3. **Endpoints:** AI routes return `403` with `code: "AI_DISABLED"`.
4. **Egress:** the shared HTTP transport allows only the Supabase host (plus GET-only policy-URL fetches); AI hosts are always denied.
5. **UI:** `capabilities.ai = false`; AI actions aren't rendered; a privacy banner is shown.

Each layer has automated tests.

## Alternatives considered
- **Runtime flag only:** too easy to misconfigure.
- **Redacted-text AI, or AI on public documents only:** possible future options; each would need a new ADR.

## Consequences
- The personal env has no AI features; manual entry and pattern suggestions only.
- Any change to `internal/ai`, config loading or outbound HTTP must keep these tests green.
