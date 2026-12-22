# 0005. Postgres-backed job queue inside the API process

- **Status:** Accepted
- **Date:** 2026-12-22

## Context
Document processing takes seconds to minutes. Render's free tier offers no background workers or cron, and instances sleep or restart at any time. Redis or managed queues would add services (and possibly cost).

## Decision
A `jobs` table claimed with `SELECT … FOR UPDATE SKIP LOCKED`, with a `lease_until` timestamp, attempt counts and exponential backoff. A small goroutine pool in the API process runs jobs. On boot, expired leases are reclaimed. Every step is idempotent (upserts keyed by document + prompt version).

## Consequences
- Jobs survive sleep and restart; no extra infrastructure.
- Jobs only progress while the API is awake (polling from an active user keeps it awake).
- Scheduled maintenance that must run while Render sleeps (sandbox cleanup) runs in GitHub Actions instead.
