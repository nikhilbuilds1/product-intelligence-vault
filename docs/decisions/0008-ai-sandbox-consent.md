# 0008. Live AI only in a consent-gated, 24-hour sandbox

- **Status:** Accepted
- **Date:** 2026-12-22

## Context
Demo testers might upload personal documents, which would then be sent to Gemini's free tier. Free quota (~500 requests/day) is also shared by all visitors.

## Decision
- The **guided demo** uses precomputed results for fictional sample documents (zero AI calls). Ordinary demo uploads are stored and pattern-scanned but **never** sent to AI.
- A separate **AI sandbox** page allows live AI only after the user ticks "no personal or confidential information" for each document and presses *Process*. The server requires `consent: true` and records `ai_consent_at`.
- Limits: 2 MB, 3 pages (checked before storage), 3 per user per day, global cap.
- Sandbox documents expire after 24 h: unreadable via the API immediately, physically deleted by an hourly GitHub Actions job through the Supabase Storage API (direct SQL deletes on storage are blocked by Supabase).

## Consequences
- Much lower risk of personal data reaching Gemini; the residual risk (a user ignoring explicit warnings) is disclosed.
- More friction to try live AI, by design.
- Sandbox documents can't become authoritative records.
