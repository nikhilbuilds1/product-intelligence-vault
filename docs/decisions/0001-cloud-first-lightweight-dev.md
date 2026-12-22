# 0001. Cloud-first; lightweight development machine

- **Status:** Accepted
- **Date:** 2026-12-22

## Context
The development Mac is also the owner's full-time work machine. The project must not consume significant CPU, RAM, disk or battery. Plan v1 required Docker (local Supabase), Ollama and Tesseract.

## Decision
All infrastructure is hosted on free tiers (Supabase, Render, Cloudflare Pages, Gemini). Locally we run only VS Code, the Vite dev server and `go run` when needed. Frontend work can use MSW mocks with no backend at all. Integration and E2E tests run in GitHub Actions, not locally.

## Alternatives considered
- **Local-first (v1):** best privacy and offline AI, but heavy and RAM-dependent.
- **Remote dev box:** no free, card-less option with enough resources.

## Consequences
- Development shares the demo Supabase project (no local DB), which requires migration discipline.
- No local AI means no privacy-preserving AI for real documents (see ADR 0003).
- System Go (1.20, used for work) is left untouched; the project uses Homebrew Go side by side.
