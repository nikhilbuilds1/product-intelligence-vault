# 0010. goose migrations embedded in Go

- **Status:** Accepted
- **Date:** 2026-12-22

## Context
The Supabase CLI's local workflow requires Docker (ADR 0001). We still need versioned, repeatable schema changes applied to two hosted projects and to CI's Postgres.

## Decision
SQL migrations live in `db/migrations/` and are embedded into a Go binary (`cmd/migrate`) using goose. They're applied with `go run ./cmd/migrate up` against `DATABASE_URL`: in CI on a fresh Postgres, then on demo, then personal. sqlc reads the same files as its schema. Migrations are append-only and follow expand → migrate → contract, because development shares the demo database.

## Consequences
- No Docker or Supabase CLI needed.
- Supabase dashboard schema edits are forbidden; all changes go through migrations.
- CI needs a stub `auth.users` table, since plain Postgres lacks Supabase's `auth` schema.
