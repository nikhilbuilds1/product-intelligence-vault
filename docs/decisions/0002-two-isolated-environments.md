# 0002. Two isolated deployments: personal and demo

- **Status:** Accepted
- **Date:** 2026-12-22

## Context
The owner wants to store real documents privately, and also run a public demo with AI for testers and interviewers. Gemini's free tier may use submitted content for training and human review, so real documents must never reach it.

## Decision
Deploy one codebase twice: **personal** (Supabase project #2, Render `api-personal`, Google sign-in with an email allowlist, AI disabled) and **demo** (Supabase project #1, Render `api-demo`, anonymous and Google sign-in, Gemini). They share no database, storage, auth users or credentials. A `deployment_mode` row in each database must match `APP_MODE` at startup.

## Alternatives considered
- **One deployment with per-user flags:** one process would hold personal DB credentials *and* the Gemini key; a bug could cross the boundary. Rejected.
- **One backend serving both databases:** same problem, and it breaks "no AI key in the personal backend". Rejected (see plan §10.4).

## Consequences
- Uses both free Supabase project slots, so there's no staging project.
- Two Render services share 750 instance-hours (expected ~135 h/month) and 5 GB bandwidth; monitored per plan §10.4.
- Two Cloudflare Pages projects share 500 builds/month.
