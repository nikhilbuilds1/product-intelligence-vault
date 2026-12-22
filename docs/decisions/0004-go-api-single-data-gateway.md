# 0004. Go API is the only data gateway

- **Status:** Accepted
- **Date:** 2026-12-22

## Context
Supabase lets browsers query Postgres directly through its Data API, protected by Row Level Security. That spreads authorisation logic across RLS policies and the frontend, and can't run the business rules (validation, AI proposal flow, quotas).

## Decision
The browser uses Supabase **only for authentication**. All data reads and writes go through the Go REST API, which verifies the Supabase JWT and scopes every query by `user_id`. RLS stays enabled on every table with no client policies and no Data API grants, as defence in depth. Uploads go through Go (validation before storage); downloads use 60-second signed URLs so file bytes don't pass through Render.

## Consequences
- One place to enforce authorisation, which is easy to test (isolation suite).
- Slightly more backend code than direct Supabase queries.
- Download traffic doesn't count against Render's 5 GB bandwidth; exports do.
