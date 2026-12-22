# Phase 1: Discovery and Architecture Proposal (v3, approved)

**Status:** v3 **approved on 22 Dec 2026**. Phase 2 (M0) has started.
**Free-tier limits checked:** 22 Dec 2026. Re-check before each deployment milestone; providers change limits often (Gemini changed its limits in Oct 2026, Groq on 14 Dec 2026).
**Revision history:** v1 (local-first: Ollama, Docker Supabase, Tesseract) → v2 (cloud-first, two isolated environments) → v3 (AI sandbox, hard AI-disabled constraint, Render hour budget, export/restore, simplicity rule). See §17 and §18 for the full change lists.

> **Simplicity rule (v3):** the AI stack is Postgres full-text search + one structured-extraction call per document. No vector databases, embeddings, autonomous agents or orchestration frameworks are added unless an eval result demonstrates a real need, and then only through an ADR.

---

## 0. Hard constraints

1. **₹0 spend.** No service may hold a payment method. Without a card, each provider's failure mode is "suspend or refuse", never "bill".
2. **Lightweight Mac.** The Mac runs VS Code, Claude Code, the Vite dev server and, when needed, `go run`. There are no Docker containers, local databases, local LLMs, OCR engines or background daemons.
3. **Real documents never reach a free-tier AI provider.** Google's Gemini API terms say free-tier content may be used to improve Google products and may be read by human reviewers. The terms tell users not to submit personal information.
4. **AI proposes, the user confirms.** No AI output becomes an authoritative record without explicit confirmation.

---

## 1. Product requirements (concise)

### Problem
People accumulate invoices, warranty cards, manuals and extended-warranty papers. When something breaks, they can't find the right document, don't know whether the warranty is still active, and can't interpret the coverage terms.

### Users
1. **You** (personal environment): your real products and documents, with AI disabled.
2. **Testers and interviewers** (demo environment): fictional sample documents and full AI features. They can explore within 30 seconds without signing up.

### Jobs-to-be-done
1. "Turn this invoice into a product record without typing." (Demo: AI. Personal: manual entry with pattern-based suggestions.)
2. "Tell me what this document is and what I need to do." (Demo.)
3. "Show me which warranties are active and which expire soon." (Both.)
4. "Answer my coverage question from my documents, with sources." (Demo.)
5. "Find the original file in seconds." (Both.)

### Product principles
- **AI proposes, the user confirms.** Every extracted field shows evidence (quoted text and page). A value without evidence is labelled *unverified*.
- **"Unknown" is a valid answer.** The system surfaces uncertainty and never guesses silently.
- **Useful without AI.** Products, uploads, warranty tracking, search and export all work with AI disabled, which is exactly how the personal environment runs.
- **No guarantees.** Coverage answers state that the manufacturer or insurer decides claims.
- **Privacy is visible.** Each environment displays what happens to uploaded files.

### MVP success criteria
- Demo: invoice upload → reviewed product in ≤ 3 user actions after processing.
- ≥ 90% classification and ≥ 85% field accuracy on the eval set with Gemini Flash-Lite.
- 100% of displayed citations reference real chunks the user owns (enforced in code).
- Zero cross-user access in the isolation test suite.
- Zero code paths that send personal-environment content to an AI provider (enforced structurally, see §3.3).
- PWA installable on Android and usable at 360 px width.

### Non-goals
Commercial launch, payments, native apps, organisations, SLAs, legal advice.

---

## 2. MVP features and postponements

### In the MVP

| Area | Personal env | Demo env |
|---|---|---|
| Auth | Google sign-in restricted to an **email allowlist** (you) | Anonymous "Try the demo" (one account per visitor) plus optional Google sign-in |
| Dashboard | ✓ | ✓ |
| Products (CRUD, search, provenance badges) | ✓ | ✓ |
| Upload PDF/JPG/PNG, camera capture, client-side image compression | ✓ | ✓ normal demo: stored + text layer + patterns only, **never AI** |
| **AI sandbox** (separate page; explicit consent per document; 2 MB / 3 pages; deleted after 24 h) | ✗ | ✓ (§5.4) |
| Original file download (signed URL) | ✓ | ✓ |
| **Text-layer extraction** from born-digital PDFs (done in Go on our server, no third party) | ✓ | ✓ |
| **Pattern-based suggestions** (dates, amounts, GSTIN, invoice no., serial-like strings; regex, not AI) | ✓ | ✓ (also used as an AI cross-check) |
| AI classification + structured extraction (Gemini, documents sent directly) | ✗ | ✓ precomputed for samples; live only in sandbox after consent |
| "What is this document?" explanation | ✗ | ✓ (precomputed for samples; on demand and cached in sandbox) |
| Review & confirm proposals | ✓ (pattern suggestions) | ✓ (AI proposals) |
| Warranties: manufacturer, extended, component, accidental damage, AMC | ✓ | ✓ |
| **Service history** (service, repair, installation entries with date, provider, cost, optional linked document); minimal CRUD, added in v3 so exports are complete | ✓ | ✓ |
| Product Q&A with citations (RAG over FTS) | ✗ | ✓ over sample and sandbox documents |
| Official policy URL as a citable source | ✓ stored and searchable | ✓ stored, searchable and usable by Q&A |
| Full-text search over products and extracted text | ✓ | ✓ |
| **Export all data** (ZIP: manifest + products, documents, warranties, service history JSON + original files) and **restore into an empty account** | ✓ (Supabase Free has no backups, §10.5) | ✓ |
| Delete all my data | ✓ | ✓ (demo accounts auto-deleted after 7 days) |
| AI usage meter, quota messages | n/a | ✓ |
| Feedback form | ✓ | ✓ |

### Deliberately postponed

| Postponed | Why |
|---|---|
| Any AI on real documents | No free, privacy-preserving option today (§6). Revisit with an explicit decision. |
| OCR for scanned/photo documents in the personal env | Hosted OCR is either third-party (privacy) or needs a card. Option for later: on-device OCR in the browser (§6). |
| Automated web search for manufacturer policies | No reliable free, card-less search API. URL ingestion covers the trust need. |
| Embeddings / pgvector | Postgres full-text search first. Add vectors only if evals show misses. |
| Vector search / embeddings / agents / orchestration frameworks | Simplicity rule (top of document). |
| Advanced repair workflows (claim tracking, reminders), reminders by email/push, Hindi, voice, family sharing, claims, insurance vault, native apps | Per brief, or no free email. |
| Multi-product invoices | One primary product per document in the MVP. |

---

## 3. Architecture

### 3.1 Diagram

```
                      ┌──────────────── GitHub (public repo) ─────────────────┐
                      │ Actions: lint · typecheck · tests (Postgres service    │
                      │ container) · mock evals · build · keep-alive cron      │
                      └──────────┬──────────────────────────────┬──────────────┘
                     auto-deploy │                              │ auto-deploy
        ─────── PUBLIC DEMO ─────┼─────────        ─────────────┼──── PERSONAL ───────
                                 ▼                              ▼
              ┌──────────────────────────┐        ┌──────────────────────────┐
              │ Cloudflare Pages         │        │ Cloudflare Pages         │
              │ React PWA  MODE=demo     │        │ React PWA  MODE=personal │
              └────────────┬─────────────┘        └────────────┬─────────────┘
                           │ HTTPS + Supabase JWT              │ HTTPS + Supabase JWT
              ┌────────────▼─────────────┐        ┌────────────▼─────────────┐
              │ Render free: api-demo    │        │ Render free: api-personal│
              │ Go API + job worker      │        │ Go API + job worker      │
              │ AI_PROVIDER=gemini       │        │ AI_PROVIDER=disabled     │
              └──┬───────────────┬───────┘        │ (no AI key; startup check│
                 │               │                │  refuses to boot if set) │
                 │      ┌────────▼───────┐        └────────────┬─────────────┘
                 │      │ Gemini API     │                     │
                 │      │ free tier      │                     │
                 │      │ fictional docs │                     │
                 │      └────────────────┘                     │
              ┌──▼───────────────────────┐        ┌────────────▼─────────────┐
              │ Supabase project #1: demo│        │ Supabase project #2:     │
              │ Auth: anonymous + Google │        │ personal                 │
              │ Postgres · private Storage│       │ Auth: Google + allowlist │
              │ (also the dev database)  │        │ Postgres · private Storage│
              └──────────────────────────┘        └──────────────────────────┘

  Your Mac (only while you work on the project):
    VS Code · Claude Code · Vite dev server (MSW mocks or → local API)
    `go run ./cmd/api` → demo Supabase, AI_PROVIDER=mock (or gemini when testing)
```

### 3.2 One codebase, two deployments
The same React app and Go API are deployed twice with different configuration. Separation happens at the **infrastructure** level, not just with a flag in the database:

- Separate Supabase projects mean separate databases, storage, auth users and keys. A bug in the demo can't read personal rows, because they don't exist in that database.
- Anonymous sign-in is **disabled** in the personal Supabase project. Google sign-in there is additionally checked against `ALLOWED_EMAILS` in Go.
- The personal API has **no Gemini key configured**. Sending content to Gemini there is impossible, not merely switched off.

### 3.3 Hard constraint: AI is disabled in the personal backend (v3)

Five independent layers enforce this, so no single mistake can break it:

| Layer | Mechanism | Verified by |
|---|---|---|
| 1. **Compile time** | The personal binary is built with `-tags personal`. Provider wiring lives in build-tagged files: `providers_demo.go` (`//go:build !personal`) links Gemini; `providers_personal.go` (`//go:build personal`) links only `disabled`. The Gemini package is **not in the personal binary at all**. | CI: `go list -deps -tags personal ./cmd/api` must not contain `internal/ai/gemini`; the build fails otherwise. |
| 2. **Startup credential check** | In personal mode the API refuses to start if `AI_PROVIDER` ≠ `disabled` or if **any** AI-looking credential exists in the environment (`GEMINI_API_KEY`, `GOOGLE_API_KEY`, `GOOGLE_GENAI_*`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `MISTRAL_API_KEY`, `COHERE_API_KEY`, and a generic `*_API_KEY` not on an explicit allowlist). | Unit tests: each variable alone → `config.Load` returns `ErrUnexpectedAICredential`. |
| 3. **Endpoints** | Every AI endpoint returns `403` Problem Details with `"code": "AI_DISABLED"`. The job pipeline stops after text layer + patterns. | Integration test table: every AI route in personal mode → 403 `AI_DISABLED`. |
| 4. **Egress guard** | All outbound HTTP uses one `http.Client` whose transport, in personal mode, allows only the configured Supabase host, plus the policy-URL fetcher (GET only, no request body, never document content). Known AI hosts (`generativelanguage.googleapis.com`, `api.openai.com`, `api.anthropic.com`, …) are always denied in personal mode. | Test: run upload → process → confirm in personal mode with a recording transport, then assert zero requests to non-Supabase hosts and zero bodies containing document bytes. |
| 5. **UI** | `GET /v1/me` returns `capabilities.ai = false`; AI actions aren't rendered; a banner says *"AI processing is off for your personal vault. Your documents are never sent to an AI service."* | Component tests. |

Configuration mistakes that are still possible, such as pointing the *demo* build at the *personal* Supabase project, are caught by a startup check: `APP_MODE` must match a `deployment_mode` row in the database, written once by the migration tool when the project is initialised.

### 3.4 Key technical decisions (to be recorded as ADRs)

| Decision | Choice | Rationale |
|---|---|---|
| Backend | Go: stdlib `net/http` routing, `pgx/v5`, **sqlc** (a code generator run on demand), `log/slog` | Your strength; demonstrates clean layering. |
| Data access | All data goes through the Go API; the frontend uses Supabase only for auth | Single authorisation point. |
| Migrations | Plain SQL files embedded in Go and applied with **goose** via `go run ./cmd/migrate` | No Supabase CLI or Docker needed; runs from your Mac or CI against the hosted DB. |
| Uploads | Multipart upload to Go → validate → Supabase Storage. Downloads use 60 s signed URLs | Validation before storage; downloads bypass Render's 5 GB bandwidth. |
| Background jobs | Postgres table queue (`FOR UPDATE SKIP LOCKED` + leases) with a goroutine worker inside the API process | Render's free tier has no background workers. Jobs survive sleep and restart. |
| Document understanding (demo) | **Gemini Flash-Lite with the PDF or image sent directly** and a JSON-schema output | Replaces OCR plus a separate LLM call. Nothing runs on your Mac (§5). |
| Text-layer extraction | Pure-Go PDF text extraction on the server; a spike in M9 picks the library | Free, private and identical in dev and prod. No system binaries on the Mac. |
| Retrieval | Postgres FTS over page-aware chunks, scoped by product | Free; pgvector later behind the same interface if evals justify it. |
| API contract | Hand-written OpenAPI 3.1 → generated TS types (`openapi-typescript`) | Contract-first, typed frontend. |
| Errors | RFC 9457 Problem Details | Typed error handling on the frontend. |
| Frontend | React, strict TS, Vite, Tailwind, shadcn/ui, React Router, TanStack Query, RHF + Zod, `vite-plugin-pwa` | As requested. Versions are pinned at scaffold time after checking official docs. |
| Frontend dev without a backend | **MSW** (Mock Service Worker) serving fake API responses in the browser | UI work needs no Go process or network calls; it also powers component tests. |

### 3.5 Environments

| Env | Frontend | API | DB/Auth/Storage | AI | Data |
|---|---|---|---|---|---|
| **Frontend-only dev** | Vite on Mac | MSW (in-browser) | none | none | fixtures |
| **Full-stack dev** | Vite on Mac | `go run` on Mac | **demo** Supabase project | mock (default) or Gemini | fictional |
| **CI** | build only | `go test` | Postgres service container on GitHub's runner | mock | fixtures |
| **Demo (public)** | Cloudflare Pages | Render `api-demo` | Supabase #1 | Gemini free | fictional only |
| **Personal** | Cloudflare Pages | Render `api-personal` | Supabase #2 | disabled | your real documents |

**Trade-off:** the free plan allows two active Supabase projects, so development shares the demo project; there's no separate staging. Mitigations: migrations are additive and backward-compatible (expand/contract), CI tests every migration on a fresh Postgres before it reaches the demo, and dev data is fictional anyway. Supabase branching would solve this but is a paid feature.

---

## 4. Database schema

Unchanged from v1 except where noted. Conventions: UUID PKs, `user_id … references auth.users(id) on delete cascade` on every user-owned table, `timestamptz`, money in integer paise plus currency, `CHECK` constraints for enums. The same schema is deployed to both projects.

```sql
profiles (id pk → auth.users, display_name, is_demo bool, ai_daily_limit int, created_at, updated_at)

products (
  id, user_id, name, category check (…10 categories…), brand, model, serial_number,
  purchase_date date, purchase_price_minor bigint, currency char(3) default 'INR', seller, notes,
  field_sources jsonb,                  -- {"purchase_date":{"source":"document","document_id":"…"}}
  search tsvector generated (name, brand, model, serial) stored,
  created_at, updated_at, deleted_at)

documents (
  id, user_id, product_id null, storage_key unique, original_filename, mime_type,
  size_bytes, sha256, page_count,
  status check ('uploaded','awaiting_consent','processing','needs_review','confirmed','stored','failed','unsupported'),
       -- 'stored' = kept without extraction (e.g. scanned doc in personal env)
       -- 'awaiting_consent' = sandbox upload; no AI until the user explicitly confirms
  is_sandbox boolean not null default false,             -- NEW in v3
  ai_consent_at timestamptz,                             -- NEW in v3: when the user confirmed AI processing
  expires_at timestamptz,                                -- NEW in v3: sandbox = created_at + 24h; reads refuse after this
  doc_type,                             -- CONFIRMED type only (user-set or user-accepted)
  text_source check ('pdf_text_layer','gemini_transcription','none'),   -- NEW in v2
  title, source_url, source_accessed_at, created_at, updated_at,
  unique (user_id, sha256))

document_extractions (                  -- proposals; never authoritative
  id, document_id, user_id,
  status check ('proposed','accepted','rejected','superseded'),
  method check ('patterns','gemini'),   -- CHANGED in v2 (was ocr/pdf_text/vision)
  classification jsonb, proposed jsonb, explanation jsonb, validation_issues jsonb,
  provider, model, prompt_version, created_at)

document_chunks (id, document_id, user_id, product_id, page, ordinal, content,
  tsv tsvector generated stored)        -- later: embedding vector(N), embedding_model

warranties (
  id, user_id, product_id, source_document_id null,
  kind check ('manufacturer','extended','component','accidental_damage','amc','insurance'),
  provider_name, component, start_date, end_date, duration_months,
  start_rule check ('purchase_date','installation_date','after_manufacturer','explicit'),
  coverage_summary, exclusions jsonb, claim_contact,
  origin check ('manual','document_confirmed'), created_at, updated_at,
  check (end_date >= start_date))

service_records (                       -- NEW in v3 (minimal; feeds export)
  id, user_id, product_id, kind check ('service','repair','installation','inspection','other'),
  service_date date not null, provider_name, description, cost_minor bigint, currency char(3),
  document_id uuid null references documents(id) on delete set null,
  created_at, updated_at)

deployment_mode (mode text primary key check (mode in ('demo','personal')))   -- NEW in v3: one row; API refuses to boot on mismatch

instance_sessions (id, service text, started_at, last_seen_at)  -- NEW in v3: Render awake-time estimate (§10.4)

conversations (id, user_id, product_id, created_at)
messages (id, conversation_id, user_id, role, content, answer jsonb, provider, model, created_at)

jobs (id, kind, payload jsonb, user_id, status, attempts, max_attempts, run_after,
      lease_until, last_error, created_at, updated_at)

ai_usage (id, user_id, task, provider, model, input_tokens, output_tokens,
          outcome check ('ok','quota_exhausted','rate_limited','provider_error','invalid_output','blocked_by_cap'),
          latency_ms, created_at)

sample_extractions (                    -- NEW in v2, demo only: precomputed results for sample docs
  sha256 pk, prompt_version, classification jsonb, proposed jsonb, explanation jsonb,
  chunks jsonb, created_at)

feedback (id, user_id, page, rating, message, created_at)
```

**Why proposals and confirmed data live in separate tables:** `documents.doc_type`, `products` and `warranties` hold only what the user confirmed. `document_extractions` holds what a method (patterns or Gemini) proposed, versioned by model and prompt. Re-running extraction creates a new row instead of overwriting history.

---

## 5. Document-processing architecture (cloud-first)

### 5.1 Why Gemini replaces Tesseract
Gemini's document understanding accepts PDFs and images directly. Per the official docs (updated Oct 2026), the limits are: up to 50 MB or 1,000 pages per PDF, page slicing (`page_options`) so we only pay tokens for the pages we send, and inline upload for files under about 20 MB. Pages are rendered to images internally; reported token cost is roughly 280–1,120 tokens per page depending on the resolution setting. A single request can therefore read the document (including scans and photos), classify it and extract fields, with no OCR engine anywhere.

**This must be validated, not assumed.** Milestone M11 starts with a **spike**: run 10 fictional sample documents through Flash-Lite and measure classification and field accuracy, including photographed receipts. If Flash-Lite is insufficient, options are: a higher resolution setting, Gemma 4 through the same API (reported free quota is far larger, but check multimodal and structured-output support), or Flash for difficult documents (20 RPD).

### 5.2 Hosted OCR alternatives evaluated

| Option | Free? | Card? | Verdict |
|---|---|---|---|
| **Gemini document understanding** | Free tier (Flash-Lite ~500 RPD) | No | **Chosen for demo** |
| OCR.space free API | 25k req/month, but **1 MB file limit, 3 pages per PDF, 500 req/day per IP**; PDF watermark | No | Rejected: too limited, and it's another third party receiving documents. Gemini already covers the need. |
| Google Cloud Vision | Free monthly units | Requires a billing-enabled project (card) | Rejected |
| Azure Document Intelligence F0 | ~500 pages/month | Azure sign-up normally asks for a card | Rejected |
| AWS Textract | Free tier | Requires a card | Rejected |
| Tesseract on Render | Free | No | Unnecessary now. It was only needed for local processing. |

### 5.3 Pipeline

```
upload (Go) ─▶ validate (size, magic bytes, page count) ─▶ store original ─▶ enqueue job
                                                                              │
 worker ◀────────────────────────────────────────────────────────────────────┘
   1. Text layer      born-digital PDF → pure-Go text extraction → chunks (FTS)     [both envs]
   2. Patterns        regex: dates (DD/MM first; ambiguity flagged), ₹ amounts with
                      lakh grouping, GSTIN, invoice no., keywords ("TAX INVOICE",
                      "WARRANTY CARD", "AMC") → tentative type + suggestions         [both envs]
   ── personal env AND normal demo uploads stop here → 'needs_review' (if suggestions) or 'stored'
   3. Sample cache    sha256 ∈ sample manifest? → copy precomputed result, 0 AI calls  [demo]
   ── sandbox uploads stop here → 'awaiting_consent'. Nothing below runs until the user
      clicks "Process with AI" after ticking the consent checkbox (ai_consent_at set).
   4. Quota guard     per-user + global daily caps (ai_usage)                         [sandbox]
   5. Gemini call     ONE request: file (≤ 3 pages) + JSON schema →
                      {type, confidence, reasons, fields{value, evidence, page, confidence},
                       pages_text[] only if no text layer}                            [demo]
   6. Validate (Go)   schema · dates · amounts · evidence quote must match text layer
                      (or Gemini transcription, weaker; flagged) · disagreement with
                      pattern classifier lowers confidence · below τ → 'unknown'
   7. Product match   deterministic: serial > brand+model > fuzzy name
   8. Save proposal   document_extractions + documents.status = 'needs_review'
   9. Review          user edits/accepts → POST /confirm → transactional write
  10. Explain (lazy)  separate Gemini call only when the user asks; cached per doc + prompt version
```

### 5.4 Demo experience and the AI sandbox (v3)

The demo has two clearly separated areas.

**A. Guided demo (primary experience, zero AI calls)**
- Sample documents (fictional brands) are processed **once**, by you, with `go run ./cmd/preprocess` (about 15–20 Gemini calls in total). Results are committed as JSON fixtures and loaded into `sample_extractions`.
- "Try the demo" seeds each visitor's account with sample products, documents, warranties and service history, plus documents in *needs review* state so visitors experience review, explanation and Q&A on precomputed results.
- Uploads in the guided demo behave exactly like the personal environment: stored, text layer + patterns, **never sent to AI**. Re-uploading a downloadable sample file (sha256 in the manifest) reuses the precomputed AI result. The cache is keyed by the sample manifest only, so a visitor's own uploads are never shared across accounts.
- Q&A in the guided demo runs only over sample documents, with its own small daily cap.

**B. AI sandbox (separate page: "/sandbox", visually distinct, amber accent)**

| Rule | Value |
|---|---|
| Entry | Separate navigation item and page with a persistent warning banner: *"Do not upload personal or confidential documents. Files here are sent to Google's free Gemini API, where Google may store them and humans may review them. Use the sample files below, or a document you created yourself."* |
| Upload | **Does not trigger processing.** Document lands in `awaiting_consent`. |
| Consent | Per document: the user must tick *"This document contains no personal or confidential information"* and press **Process with AI**. The server rejects the request without `consent: true` and records `ai_consent_at`. |
| Limits | PDF/JPG/PNG; **≤ 2 MB**; **≤ 3 pages** (PDF page count checked server-side *before* storage; images count as 1); 3 sandbox documents per user per day; sandbox shares the global AI cap. |
| Retention | `expires_at = created_at + 24h`. After expiry, the API treats the document as gone immediately (404, no signed URLs). Physical deletion happens through the hourly GitHub Actions cleanup (below). The UI shows "Deletes in 23 h". |
| Isolation | Sandbox documents can't be linked to products or confirmed into authoritative records; they're for trying the AI only. |
| Downloadable samples | Fictional files offered on the page, so the safe choice is the easy one. |

**Sandbox cleanup without waking Render**
Supabase blocks direct `DELETE FROM storage.objects` (since Mar 2026, files must be removed through the Storage API). The cleanup is therefore a small Go command, `cmd/cleanup`, run by a **GitHub Actions schedule every hour** with the *demo* service credentials stored as GitHub secrets. It lists expired sandbox documents, deletes their files through the Storage API, then deletes the rows. Expired-but-not-yet-purged files are already unreachable through the API, so worst-case physical deletion is about 25 hours after upload (GitHub may delay scheduled runs). This uses no Render hours, and it also keeps the demo Supabase project active.

### 5.5 Q&A (RAG) — demo only
1. The product is checked against the user in SQL, so the model only receives that user's data.
2. Context: confirmed product facts, confirmed warranties with status computed in Go, and the top-k FTS chunks from that product's documents and policy URLs, each labelled `S1…Sn` and delimited as untrusted.
3. Output schema: `{answer, categories[specification|manufacturer_warranty|extended_warranty|accidental_damage|insurance], confidence, citations[{source_id, quote}], unknowns[]}`.
4. Go removes citations that refer to unknown sources or quote text not present in the source. If no valid citation remains, the UI shows "I couldn't find this in your documents."
5. A fixed disclaimer states that the manufacturer or insurer decides claims.

### 5.6 AI concepts covered
Structured output plus validation, grounding through verified evidence, confidence you compute rather than trust, prompt versioning, multimodal document input, page slicing for cost control, caching, RAG with citation enforcement, and prompt-injection defence through architecture.

### 5.7 Evaluation
`evals/` contains about 30–50 synthetic documents: invoices, warranty cards, extended warranties, AMC contracts, manual excerpts, unknown documents, blurry photos and **injection documents**. CI runs the pipeline against the **mock** provider (tests logic and validation, zero quota). `go run ./cmd/eval -provider=gemini` runs the real-model eval manually; it uses about 40 of the roughly 500 daily Flash-Lite calls, so run it after demo traffic has passed. Reports are saved in `evals/reports/` as interview evidence.

---

## 6. Functionality limited by avoiding local AI

| Limitation | Impact | Possible future option (each needs your approval; none is planned now) |
|---|---|---|
| **No AI on real documents** | Personal env has no classification, extraction, explanation or Q&A. Manual entry with pattern suggestions only. | (a) **On-device browser AI or OCR** (e.g. tesseract.js on your phone, run on demand, data stays on device). (b) **AI on public documents only**: manufacturer manuals and policy pages contain no personal data and could be sent to Gemini from the personal env with an explicit per-document confirmation. (c) A redacted-text mode (strip names, phones, addresses before sending). This is imperfect and needs careful review. |
| **No OCR for scans/photos in the personal env** | Scanned documents are stored and downloadable, but their text isn't searchable; you add the title, type and dates manually. | Same as (a). |
| **Demo quality is capped by free models** | Flash-Lite may misread poor photos or complex invoices; Flash allows only ~20 RPD. | Spike in M11 measures it. Review/correct UI absorbs errors by design. |
| **Demo capacity is small** | ~500 Flash-Lite calls/day shared by all visitors; Google states free limits are not guaranteed. | Precomputed samples, caps, lazy explanations. |
| **Page cap for AI** | Sandbox sends at most 3 pages per document (2 MB); long manuals are only searchable through their text layer. | Raise if quota allows. |
| **Live AI only in the sandbox** | Visitors see AI on precomputed samples; live AI needs an explicit opt-in on a separate page, which adds friction by design. | Accepted trade-off for safety. |
| **Dependence on Google availability** | If Gemini is down or quota is gone, demo AI pauses. | App remains fully usable without AI; clear status messages. |
| **Evidence verification is weaker for images** | For photos, the only text source is Gemini's own transcription, so verification is self-referential. | Flagged in the UI as "read from image, verify carefully". |
| **Your own daily use is less impressive than the demo** | The "magic" is visible only on fictional documents. | Interview story: deliberate privacy-driven design. |

---

## 7. React folder structure

```
apps/web/src/
├─ app/                 router.tsx (lazy routes, guards) · providers.tsx · layouts/ (AppShell: sidebar ≥md, bottom nav <md)
├─ features/
│  ├─ auth/             useSession, LoginPage, RequireAuth, DemoEntry
│  ├─ dashboard/
│  ├─ products/         api.ts (query keys + fetchers) · hooks.ts · schemas.ts (Zod) · components/ · pages/
│  ├─ documents/        UploadDropzone, CameraCapture, ProcessingStatus, ReviewPage, ExplainPanel
│  ├─ warranties/
│  ├─ assistant/        ChatThread, CitationChip, SourceDrawer
│  └─ settings/         Profile, Export, Delete data, AI usage, Feedback, Privacy notice
├─ components/ui/       shadcn primitives (owned code)
├─ components/          EmptyState, PageHeader, ErrorState, PrivacyBanner, ServerWakingNotice
├─ lib/
│  ├─ api/              fetch client, auth header, Problem Details → typed errors, wake/retry logic
│  ├─ api/schema.d.ts   GENERATED from api/openapi.yaml
│  ├─ env.ts            Zod-validated VITE_* config incl. APP_MODE ('demo' | 'personal')
│  ├─ capabilities.ts   what the current env/server allows (AI on/off) → drives UI
│  ├─ supabase.ts       auth client only
│  └─ dates.ts, money.ts, image.ts
├─ mocks/               MSW handlers + fixtures (dev and tests)
└─ main.tsx
```
Rule: features never import other features' internals.

Capabilities come from the **server** (`GET /v1/me` returns `capabilities: {ai: false, …}`), not just a build flag. The UI can't offer something the API would refuse. This doubles as a good lesson in server-driven UI state.

### Repository layout
```
apps/web/            React PWA
apps/api/            Go: cmd/{api,migrate,preprocess,eval}, internal/{http,domain,store,jobs,ai,extract,blob,warranty,config}
api/openapi.yaml     contract
db/migrations/       SQL (embedded into Go)
evals/               synthetic docs, expected outputs, reports
samples/             fictional demo documents + precomputed results
docs/                architecture, API, ADRs, checklists, limitations
.github/workflows/   ci.yml, deploy checks, keep-alive.yml
CLAUDE.md · README.md · .env.example (never .env)
```

---

## 8. API design

Same as v1, with these additions and changes:

```
GET    /healthz                     API process alive (no DB): used for wake-up ping
GET    /readyz                      API + DB reachable → 200 | 503 {type: database-unavailable}
GET    /v1/me                       profile + capabilities {ai, qa, explain} + quota remaining
POST   /v1/demo/seed                demo only (404 in personal mode)
GET    /v1/export                   streams ZIP (format in §10.5)
POST   /v1/import                   restore a ZIP into an EMPTY account (409 if account has data)
DELETE /v1/me                       delete rows, storage objects, auth user

POST   /v1/sandbox/documents        demo only: upload (2 MB / 3 pages) → 'awaiting_consent'
POST   /v1/sandbox/documents/{id}/process   body {consent: true} required → enqueue AI job
GET    /v1/sandbox/documents        list (non-expired only)

/v1/products/{id}/service-records … CRUD (v3)

/v1/products …                      CRUD, search, timeline (unchanged)
POST   /v1/documents                multipart upload → 202
GET    /v1/documents/{id}           status + latest proposal (polled while processing)
GET    /v1/documents/{id}/file      302 → 60 s signed URL
POST   /v1/documents/{id}/retry
POST   /v1/documents/{id}/explanation   403 AI_DISABLED in personal mode; precomputed only for non-sandbox demo docs
POST   /v1/documents/{id}/confirm   Idempotency-Key header
POST   /v1/documents/{id}/reject
POST   /v1/sources/url              SSRF-guarded fetch of an official policy page
/v1/warranties …                    CRUD, filter by status
POST   /v1/products/{id}/questions  403 AI_DISABLED in personal mode
POST   /v1/feedback
```

Problem Details carry a stable machine-readable `code` extension. Codes the frontend handles: `VALIDATION`, `NOT_FOUND` (also used for other users' IDs), `UNAUTHENTICATED`, `NOT_ALLOWLISTED`, `QUOTA_EXHAUSTED` (with `retry_at`), `AI_DISABLED`, `AI_UNAVAILABLE`, `CONSENT_REQUIRED`, `DATABASE_UNAVAILABLE`, `FILE_TOO_LARGE`, `TOO_MANY_PAGES`, `UNSUPPORTED_FILE`, `DUPLICATE_DOCUMENT`, `IMPORT_INVALID`, `ACCOUNT_NOT_EMPTY`.

---

## 9. AI provider strategy

```go
type DocumentAI interface {
    Analyze(ctx, doc DocumentInput, schema Schema) (Analysis, error)
    Explain(ctx, …) (Explanation, error)
    Answer(ctx, …) (Answer, error)
}
// implementations: gemini, mock, disabled
// typed errors: ErrQuotaExhausted{RetryAt} · ErrRateLimited{RetryAfter} · ErrUnavailable · ErrInvalidOutput · ErrAIDisabled
```

| Provider | Limits (checked 22 Dec 2026) | Exhausted → | Use |
|---|---|---|---|
| **mock** | unlimited, deterministic, configurable failure modes | n/a | dev default, CI, tests |
| **disabled** | n/a | always `ErrAIDisabled` | personal env |
| **Gemini free** | Per Google Cloud project, *not guaranteed*: Flash-Lite ~15 RPM / ~500 RPD; Flash ~5 RPM / 20 RPD; Gemma 4 reportedly ~30 RPM / 14,400 RPD; ~250k TPM. Daily reset at midnight Pacific (13:30 IST). Documents ≤ 50 MB / 1,000 pages. Content may be used for training and read by reviewers. | HTTP 429. Retry per-minute 429s with backoff; on per-day 429s stop and show "AI limit reached, resets 13:30 IST". No fallback to anything paid. | demo only; Flash-Lite default; per-task model configurable |

**Cost guardrails**
1. The Gemini key lives in a Google Cloud project **with no billing account**. Attaching billing converts usage to the paid service. This is documented in the README and checklist.
2. Our own caps sit below Google's: global 400/day (of ~500), per demo user 10 AI calls/day, per uploaded document one analysis plus explicit retries only.
3. Precomputed samples and an sha256 cache; explanations generated lazily and cached.
4. Every call is logged in `ai_usage`; Settings shows usage; an admin-only endpoint shows today's global usage.
5. No other AI provider is wired in. Adding one would require a new adapter and an ADR.

---

## 10. Free-tier constraints and deployment

### 10.1 Services (all card-less)

| Service | Card? | Limits (checked 22 Dec 2026) | At the limit | Can it charge? | Our usage |
|---|---|---|---|---|---|
| **Cloudflare Pages** | No | 500 builds/month per account (shared by both projects), 1 concurrent build, 20k files, 25 MiB/file; static requests and bandwidth unlimited; old deployments pruned after 30 days | Builds refused until next month; site keeps serving | No (Workers Paid is opt-in) | 2 projects; build only on `main` |
| **Render free web services** | No | 750 instance-hours/month **shared across both services**; sleep after 15 min idle, ~1 min wake; **5 GB outbound bandwidth/month per workspace**; 500 build minutes; 512 MB RAM; no free background workers or cron | All free services **suspended until next month** (no charge **only because there is no card**: with a card, bandwidth overage bills $0.15/GB) | **Only if a card is added → never add one** | 2 services; both mostly asleep, so hours are ample; downloads bypass Render |
| **Supabase Free** (×2 projects) | No | 2 active projects; per project: 500 MB DB, 1 GB storage, 5 GB egress, 50k MAU; 2 GB disk (read-only at 95%); pause after ~7 days inactivity (manual restore from dashboard); **no backups**; 1-day logs; built-in email only to team addresses | Grace period, then possible read-only, 402 or pause | No (no card) | demo: per-user 25 MB / 15 docs, 10 MB per file, demo accounts deleted after 7 days. personal: 10 MB per file, you manage |
| **Gemini API free** | No | see §9 | 429 until reset | Only if billing is attached → never attach | demo only |
| **GitHub** (public repo) | No | Actions minutes unlimited for public repos; secret-scanning push protection | — | No | CI, keep-alive |
| **Cloudflare Turnstile** | No | free | — | No | anonymous demo sign-in |
| **Google OAuth client** | No | free (OAuth consent screen in "testing" mode allows up to 100 test users; enough for beta) | — | No | both envs |

**Estimated monthly operating cost: ₹0.** Optional custom domain is the only possible cost, and it isn't needed.

### 10.2 Designing for sleep, pause and outages

| Situation | Behaviour |
|---|---|
| Render asleep | The frontend calls `/healthz` when the app loads; requests that take longer than 3 s show "Waking up the server (free hosting, ~1 min)…", with automatic retry using backoff in the API client. TanStack Query retries idempotent GETs only. |
| Job interrupted by sleep or restart | Job rows hold a lease (`lease_until`). On boot the worker reclaims expired leases; `attempts` caps retries at 3, then `failed` with a Retry button. Every step is idempotent (upserts keyed by document ID + prompt version). |
| Instance sleeps mid-job | Render sleeps only after 15 min with **no inbound requests**; the frontend's status polling counts as traffic while a user waits. If the user leaves, the job resumes on next wake. |
| Supabase paused or unreachable | `/readyz` → 503 `database-unavailable`; API returns that Problem type; UI shows "The database is paused (free tier). It usually needs a manual restore. Your data is safe." The worker backs off. |
| Prevent pause | Demo Supabase: touched hourly by the sandbox cleanup job. Personal Supabase: a GitHub Actions cron every 3 days calls `api-personal /readyz`, which runs a real query. No personal DB credentials live in GitHub. Supabase's definition of "sufficient activity" is vague, so the pause handling above still matters. |
| Gemini quota exhausted | Demo shows an AI-limit notice with the reset time; upload still works and proposals can be requested later. |
| Monthly Render suspension (hours or bandwidth) | Frontend detects the failing API and shows a static "Backend is resting until the 1st" notice. Documented in limitations. |

### 10.3 Deployment plan

1. **Supabase:** create `piv-demo` (anonymous + Google enabled, Turnstile on) and `piv-personal` (Google only, anonymous off). Region: **Mumbai (ap-south-1)**, close to you and keeps data in India. Private bucket `documents` in each.
2. **Render:** two free web services from the repo (native Go runtime, no Docker needed now that Tesseract is gone), region **Singapore** (nearest available). Separate environment variables per service. **No payment method on the workspace.**
3. **Cloudflare Pages:** two projects from the same repo/branch with different `VITE_*` variables (`VITE_APP_MODE`, `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
4. **Migrations:** CI tests them on a fresh Postgres; then `go run ./cmd/migrate up` is run (manually at first, later a manual-trigger workflow) against demo, then personal.
5. **Secrets:** stored only in Render, Cloudflare and GitHub Actions secrets. `.env` is git-ignored, `.env.example` lists names only, and GitHub push protection plus a gitleaks CI step block committed keys.

### 10.4 Render instance-hour budget (v3)

**Facts (Render docs, checked 22 Dec 2026):** 750 free instance-hours per calendar month, **shared by every free web service in the workspace**. A service consumes hours only while running; **a spun-down service consumes none**. A service spins down after 15 minutes with no inbound requests. If the pool runs out, **all** free services are suspended until the 1st, without charge as long as no card is on file. Outbound bandwidth (5 GB per month) is also shared by both services.

**Expected usage.** Every wake-up costs at least about 15 minutes (the idle timeout) plus the active time.

| Source of awake time | api-demo | api-personal |
|---|---|---|
| Your own development checks against deployed APIs | ~10 h | ~5 h |
| Personal use (≈ 2 sessions/day × ~25 min) | — | ~25 h |
| Demo visitors during beta (≈ 10 sessions/day, partly overlapping, ~25 min each) | ~90 h | — |
| Keep-alive pings (personal every 3 days × 15 min) | — | ~3 h |
| Sandbox cleanup | 0 h (runs in GitHub Actions, talks to Supabase directly) | — |
| **Expected total** | **~100 h** | **~33 h** → **~135 h of 750 (18%)** |
| **Pessimistic** (demo shared publicly and visited throughout the day, ~16 h/day awake) | ~480 h | ~40 h → **~520 h (69%)** |

**Biggest risk: something keeps a service awake forever.** Examples: an uptime monitor pinging every few minutes, a forgotten browser tab polling, or a bot hitting the URL. A service awake 24/7 uses ~744 h by itself. Mitigations built in:
- Status polling runs only while a document is `processing`, and TanStack Query pauses polling when the tab is hidden (`refetchIntervalInBackground: false`).
- No third-party uptime monitors; the only scheduled ping is personal keep-alive every 3 days.
- Rate limiting per IP on unauthenticated routes; `/healthz` is cheap but still counts as traffic, so it's called once per app load, not on an interval.

**Monitoring**
1. **Render dashboard** → workspace *Billing/Usage* shows free instance-hours used this month. Check weekly during the beta (this is in the beta runbook).
2. **App-level estimate:** each API instance records an `instance_sessions` row at boot and updates `last_seen_at` at most every 5 minutes while handling requests. `GET /v1/admin/usage` (allowlisted admin only) sums awake time per service this month and today's AI calls. A weekly GitHub Actions job reads it from the demo API; the personal service is checked manually.
3. **Threshold:** if month-to-date use passes **60% before the 20th**, the demo enters "static mode" (below) until the 1st.

**Simpler alternative considered: one backend serving both environments.** Rejected. A single process would hold both the personal database credentials and the Gemini key at the same time, violating the hard constraint in §3.3: a bug or injected request in demo code could reach personal data, and the "no AI key in the personal backend" guarantee would disappear. With the budget above at 18% expected, two backends don't consume too much capacity, so the separation is worth keeping.

**Contingency if hours become tight:** a **static demo mode**. The guided demo's sample data already exists as JSON fixtures, so the demo frontend can run the guided tour entirely in the browser (the same MSW handlers used in development), with no backend calls. The sandbox and sign-in are unavailable in that mode. Switching is one Cloudflare environment variable plus a rebuild. This reduces api-demo usage to near zero while personal stays online.

### 10.5 Backups, export and restore (v3)

**Supabase Free has no automatic backups.** If data is deleted by mistake, a project is lost, or an account issue occurs, Supabase can't restore it. A paused project can still be restored for up to a year, but that isn't a backup. The app shows this in Settings → Data, and the README states it. **Your export ZIP is your backup**; keep it (and ideally your original paper or PDF copies) somewhere else, such as Google Drive or your phone.

**Export format (`piv-export` v1)**
```
piv-export-2026-12-22T10-15-00Z.zip
├─ manifest.json
├─ data/
│  ├─ products.json
│  ├─ documents.json          metadata only (filename, type, sha256, size, dates, product link, extracted text optional)
│  ├─ warranties.json
│  └─ service_records.json
└─ files/
   └─ {document_id}/{sanitised_original_filename}
```
```json
// manifest.json
{
  "format": "piv-export",
  "format_version": 1,
  "exported_at": "2026-12-22T10:15:00Z",
  "app_version": "0.4.0",
  "schema_version": 12,
  "source_mode": "personal",
  "counts": { "products": 14, "documents": 37, "warranties": 18, "service_records": 6 },
  "files": [ { "path": "files/…/invoice.pdf", "document_id": "…", "sha256": "…", "size_bytes": 182344 } ]
}
```
- Excluded: AI proposals, chat history, usage logs, sandbox documents (ephemeral by design). The file is self-describing and human-readable without the app.
- Generated as a stream (`archive/zip` writer), so memory stays flat on the 512 MB instance. Export traffic goes through Render's 5 GB bandwidth; a personal export of ~200 MB is fine monthly. Documented.

**Restore (`POST /v1/import`)**
- Restores into an **empty** account only (MVP). Merge or conflict resolution is out of scope.
- Validates the manifest format and version, every file's sha256 and size, the JSON against schemas, and referential integrity (warranty → product, record → document). It's all-or-nothing in a DB transaction; uploaded files are cleaned up if the transaction fails.
- IDs are re-generated and references remapped, so an export can be restored into a different project (e.g. demo → test) without ID collisions.
- Upload limit for imports: 250 MB, streamed to a temporary file (ZIP needs random access).

**Restore test (automated, CI):** seed user A with products, documents (with files), warranties and service records → export → import into empty user B → assert equal content (ignoring IDs and timestamps), identical file hashes and preserved relationships. Further tests cover corrupted files (hash mismatch), missing manifest, unknown format version, and import into a non-empty account (409).

---

## 11. Security and privacy

### 11.1 Controls (carried over from v1)
- Every repository method takes `userID`; cross-user access returns 404 and is tested on every endpoint.
- RLS is enabled on all tables with no client policies and no Data API grants, as defence in depth; Go connects with a dedicated role.
- Go verifies Supabase JWTs via JWKS (`exp`, `aud`, `iss`). Personal env additionally checks the email allowlist.
- Private buckets, keys namespaced `users/{uid}/…`, signed URLs valid for 60 s, service key only on the server.
- Uploads: streaming size limit, MIME type from magic bytes, page cap, filenames never used in paths.
- Prompt injection: document content is delimited as untrusted; the model has no tools or write access; it only sees the current user's data, scoped in SQL; output is schema-validated; a human confirms; injection docs are part of the eval set.
- SSRF guard on policy-URL fetch: HTTPS only, block private/loopback/link-local IPs after DNS resolution, re-check on redirect, size and time limits.
- No `dangerouslySetInnerHTML` on AI or document content; no analytics.
- **Logs never contain document text, extracted fields, tokens or signed URLs** (new emphasis: Render keeps logs on a third party).

### 11.2 Trade-offs you are accepting

| Trade-off | Detail | Mitigation |
|---|---|---|
| **Real documents stored on a free third-party host** | Supabase encrypts at rest, but Supabase (and its cloud provider) operate the infrastructure; no client-side encryption. | Don't store highly sensitive documents (ID cards, bank statements). Client-side encryption is possible later but would block server-side text extraction. |
| **No backups** | Free Supabase has no automatic backups; a paused project stays restorable for up to a year, but a mistake or account issue can lose data. | **Export ZIP** feature; keep originals elsewhere (e.g. your phone or Drive). Documented in-app. |
| **Personal API is publicly reachable** | `api-personal.onrender.com` is on the internet. | Auth required on every route except health; allowlist; rate limiting; no data in errors. |
| **Single-account security** | Your Google account is the only key to the personal vault. | Use 2FA on that Google account. |
| **Demo visitors may ignore warnings** and upload real documents | Much reduced in v3: ordinary demo uploads never reach AI. The residual risk is a visitor who goes to the separate sandbox, reads the warning, ticks the "no personal information" box and still uploads a real document. | Separate sandbox page; per-document consent; 2 MB / 3 pages; 3 per day; deleted after 24 h; downloadable fictional samples. The remaining risk is disclosed and can't be eliminated technically. |
| **Demo content goes to Google** | Fictional samples and visitor uploads may be reviewed by Google. | Fictional data only; disclosed. |
| **Dev shares the demo database** | A buggy migration during development could affect the public demo. | CI migration tests; expand/contract migrations; demo data is disposable. |
| **Config mistake could enable AI in personal env** | Same codebase, different config. | Startup assertion refuses to boot; personal env has no key to leak; unit test. |
| **Public repo** | Code and sample docs are visible. | Nothing secret in code; fictional samples only; push protection + gitleaks; `.gitignore` covers `.env*`, `*.pem`, `personal/`, `uploads/`. |
| **India's DPDP Act** | Not relevant while it's just you plus testers on fictional data; it becomes relevant if launched commercially. | Noted in known limitations. |

**We will not claim** production-grade security, backups or uptime anywhere.

---

## 12. Testing strategy (no local infrastructure)

| Layer | Runs where | Tooling | Examples |
|---|---|---|---|
| Go unit | Mac + CI | `testing`, table-driven | Warranty date engine (month ends, leap years, extended-after-manufacturer, inclusive end, IST "today"); pattern extractor (DD/MM ambiguity, ₹1,23,456.00, GSTIN); validation (unverified evidence, future dates, low confidence → unknown); **AI-disabled constraint**: each AI credential variable → boot refused, `AI_PROVIDER≠disabled` → refused, egress transport denies AI hosts |
| **Build constraint** | CI | `go list -deps -tags personal` | Personal binary's dependency list contains no `internal/ai/gemini` (or any AI SDK) |
| **Sandbox rules** | CI | integration | Upload → `awaiting_consent` and **zero** provider calls; process without `consent:true` → `CONSENT_REQUIRED`; > 2 MB / > 3 pages rejected before storage; expired doc → 404 and no signed URL; cleanup command removes files via Storage API then rows; normal demo upload never calls the provider |
| **Export/restore** | CI | integration | Round-trip equality (§10.5); corrupted hash, bad manifest, non-empty target |
| Go integration | **CI only by default** (Postgres service container, stub `auth` schema); optionally from your Mac against a throwaway schema on the demo DB | `httptest`, pgx | CRUD, upload → job → proposal (mock AI), confirm transaction, **user isolation on every endpoint**, quota caps, lease recovery after a simulated crash, `database-unavailable` handling, **every AI route in personal mode → 403 `AI_DISABLED`**, personal pipeline run with recording transport → zero non-Supabase requests |
| Provider failures | Mac + CI | mock provider | timeout, per-minute 429 (retry), per-day 429 (stop), malformed JSON, schema-valid wrong data, ai-disabled |
| Frontend unit/component | Mac + CI | Vitest, React Testing Library, MSW | forms, review flow, polling, each Problem type, capability-driven UI (personal mode hides AI) |
| E2E | **CI only** (no local browsers running in the background) | Playwright against Vite + MSW, plus a small smoke suite against the deployed demo | demo entry → sample doc review → product → warranty → question → citation |
| AI evals | CI (mock) / manual (Gemini) | `cmd/eval` | §5.7 |
| Accessibility | CI | axe via Playwright | no critical violations |

---

## 13. Roadmap

Each milestone follows the same loop: concept explanation → small commits → tests → verification commands → failure scenarios → checklist updates.

**Phase 2: Foundation**
- **M0 Setup (lightweight):** upgrade Go; `go install` sqlc; repo skeleton, README, CLAUDE.md, docs (architecture, API, ADRs, learning and feature checklists, limitations), `.gitignore`, gitleaks, Conventional Commits. *No Docker, Ollama, Tesseract, Postgres or Supabase CLI.*
- **M1 Frontend shell:** Vite + React + strict TS, Tailwind, shadcn, router, responsive AppShell, theme, EmptyState, MSW. *Learn: components, props, composition, TS for props.*
- **M2 Go API skeleton:** config with the **AI-disabled hard constraint** (build tags, credential rejection, egress guard, tests), slog, middleware, `/healthz` and `/readyz`, Problem Details with `code`, OpenAPI v0 → TS types. Render deploy of a hello-world API (proves the pipeline early).
- **M3 Database:** create both Supabase projects, goose migrations, sqlc, CI Postgres integration harness.
- **M4 Auth:** Google sign-in + anonymous demo sign-in (Turnstile), JWT verification, allowlist, RequireAuth, capabilities endpoint, isolation test scaffold. *Learn: context, custom hooks, effects.*

**Phase 3: Products**
- **M5** Product API + tests. **M6** Products UI (TanStack Query, RHF + Zod). **M7** Dashboard, empty states, responsive pass, server-waking UX.

**Phase 4: Document intelligence**
- **M8** Upload (validation, blob store, dropzone, camera, client compression) and signed-URL download.
- **M9** Job queue + leases + text-layer extraction (library spike) + chunking + status polling UI.
- **M10** Pattern extractor + review/confirm flow (**this completes the personal env's core loop**).
- **M11** Gemini spike on samples → AI provider layer (gemini/mock/disabled), quotas, `ai_usage`, classify + extract + validate, eval set v1.
- **M12** **AI sandbox** (consent flow, limits, 24 h expiry, `cmd/cleanup` + hourly workflow), product matching, AI review UX, warranty creation from documents. **M13** Lazy explanations + sample preprocessing. **M14** Warranty engine + overview page + **service history CRUD**.

**Phase 5: Assistant**
- **M15** FTS retrieval + retrieval evals. **M16** Q&A with citation validation, chat UI, source drawer. **M17** Policy-URL ingestion (SSRF guards).

**Phase 6: Quality**
- **M18** **Export ZIP + restore + round-trip tests**, delete-my-data, accessibility, Playwright, PWA (manifest, service worker, Android share target), testing on your phone.

**Phase 7: Beta**
- **M19** Production config for both environments, keep-alive, sample preprocessing + demo seeding, privacy notices, feedback form, limitations page.
- **M20** Invite 5–10 testers, triage feedback, write a case study.

---

## 14. Technical challenges

1. **Flash-Lite accuracy on photos and complex GST invoices** (multiple totals, CGST/SGST). The M11 spike decides whether that's acceptable before building on it.
2. **Indian formats:** DD/MM vs MM/DD ambiguity, lakh-grouped amounts.
3. **Warranty start-date semantics:** purchase vs installation date, extended warranty starting after the manufacturer warranty, component warranties.
4. **Text extraction quality from pure-Go PDF libraries** varies by PDF generator; the M9 spike tests real-world e-invoice formats.
5. **Cold starts** (~1 min) feel broken without good UX.
6. **Supabase connections from Render:** the free direct connection is IPv6-only, so use the pooler (session mode, or configure pgx for transaction mode without prepared-statement caching).
7. **Shared quota under bursty demo traffic** (e.g. a recruiter and their colleagues at once). Precomputed samples keep the demo working with zero quota.
8. **No staging:** development shares the demo DB, which demands migration discipline.
9. **512 MB RAM on Render:** stream uploads, avoid buffering whole files, worker concurrency of 1–2.
10. **Mobile review UX:** document preview plus form on a small screen (tabs on mobile, split view on desktop).

---

## 15. Resume-worthy outcomes

- Designed a **privacy-segregated, two-environment architecture** from one codebase: AI-enabled public demo and AI-free personal vault, with the privacy guarantee enforced structurally (no key present, boot-time assertion) instead of a UI toggle.
- Built a **human-in-the-loop document pipeline** using multimodal LLM document understanding, JSON-schema outputs, code-verified evidence, versioned proposals and user confirmation before any authoritative write.
- Built a **provider-agnostic AI layer** (Gemini / mock / disabled) with typed quota errors, per-user and global caps, precomputed-result caching and no paid fallback, running at **₹0/month**.
- Implemented **RAG with enforced citation validity**, plus an evaluation harness covering accuracy and prompt-injection resistance.
- Built a **durable Postgres job queue** (`SKIP LOCKED`, leases, idempotent steps) that survives free-tier sleeps and restarts.
- Shipped an **installable, mobile-first React + TypeScript PWA** with server-driven capabilities, typed OpenAPI contracts, MSW-backed development, an Android share target and graceful cold-start/outage UX.
- Wrote **user-isolation tests for every endpoint** and ran a **public beta** with real testers.

---

## 16. Decisions confirmed by you (22 Dec 2026)
1. Cloud-first; no local AI, Docker, Postgres or OCR on the Mac.
2. Public GitHub repo, with secrets, personal documents and sensitive config excluded.
3. English-only MVP.
4. Real documents never go to free-tier AI; the demo uses fictional documents only.

---

## 17. Changes from v1

| Area | v1 | v2 |
|---|---|---|
| Local machine | Docker (Supabase stack), Ollama, Tesseract, Poppler | Vite + `go run` only; MSW for frontend-only development |
| Environments | local (private vault) + beta | **personal** (hosted, AI disabled) + **demo** (hosted, Gemini) + CI |
| Your real documents | processed locally by Ollama + Tesseract | stored privately, **no AI**; text-layer extraction + regex suggestions only |
| OCR | Tesseract (local and in the Render Docker image) | **Gemini document understanding** in the demo; none in the personal env |
| AI providers | ollama / gemini / mock | gemini / mock / **disabled** |
| AI calls per document | classify+extract + lazy explain | same, plus **precomputed sample results** and an sha256 cache |
| Migrations | Supabase CLI (Docker for local) | goose, embedded in Go |
| Dev database | local Supabase | demo Supabase project (fictional data); CI uses a Postgres service container |
| Render | 1 service, Docker image with Tesseract | 2 services, native Go runtime, sharing 750 h and 5 GB |
| Cloudflare Pages | 1 project | 2 projects, shared 500 builds |
| Supabase | 1 beta + 1 spare | demo + personal (uses both free slots, no staging) |
| New features | none | **Export ZIP**, `/readyz`, server-driven capabilities, privacy banners, DB-paused UX |
| Billing guardrail | no billing on the Gemini project | also **never add a card to Render** (bandwidth overage only bills with a card) |
| Dropped questions | Mac RAM | n/a |

---

## 18. Changes from v2 → v3

| Area | v2 | v3 |
|---|---|---|
| Demo uploads | Any upload processed by Gemini after a checkbox | Normal demo uploads **never** reach AI; live AI only in a separate **AI sandbox** with per-document consent, 2 MB / 3 pages, 3/day, **deleted after 24 h** (§5.4) |
| Primary demo | Seeded samples + live uploads | Seeded, **precomputed** samples are the primary experience (zero AI calls) |
| Personal AI guard | Startup check + disabled provider | **Five layers**: build tag (Gemini not compiled in), credential rejection, `AI_DISABLED` on endpoints, egress allowlist, UI capabilities; all covered by automated tests (§3.3) |
| Render | "hours are ample" | Measured budget (~135 h expected / ~520 h pessimistic of 750), monitoring (dashboard + `instance_sessions` + admin endpoint), 60% threshold, static-demo contingency; one shared backend evaluated and rejected (§10.4) |
| Export | ZIP of originals + JSON | Versioned format with manifest and checksums, service history included, **restore endpoint**, automated round-trip test, explicit no-backup notice (§10.5) |
| Service history | Postponed | Minimal CRUD in MVP (M14) |
| Error codes | Problem `type` only | Stable `code` extension (`AI_DISABLED`, `CONSENT_REQUIRED`, …) |
| Cleanup | In-process worker | Hourly GitHub Actions `cmd/cleanup` via the Storage API (Supabase blocks direct SQL deletes on storage) |
| AI scope | FTS first, vectors later if needed | Same, now a written **simplicity rule**: no vectors, embeddings, agents or orchestration without eval evidence + ADR |
| Mac Go toolchain | "upgrade Go" | System Go 1.20 left untouched (work machine); project uses Homebrew Go side by side |

---

## Sources (checked 22 Dec 2026)
- Gemini document understanding: https://ai.google.dev/gemini-api/docs/document-processing · rate limits: https://aistudio.google.com/docs/rate-limits · pricing: https://ai.google.dev/gemini-api/docs/pricing · terms: https://aistudio.google.com/docs/terms · free-tier readings: https://www.aifreeapi.com/en/posts/google-gemini-api-free-tier · tokens per page: https://leanopstech.com/blog/pdf-tokens-per-page/
- Supabase pricing: https://supabase.com/pricing · summaries: https://fastero.com/blog/supabase-free-tier, https://expresstech.io/supabase-free-tier/
- Render free tier: https://render.com/docs/free · https://justinmckelvey.com/blog/is-render-free
- Cloudflare Pages limits: https://developers.cloudflare.com/pages/platform/limits/
- OCR.space free API: https://ocr.space/ocrapi · https://agentdeals.dev/vendor/ocr-space
- Hosting comparisons: https://flaviocopes.com/hosting-free-tiers/, https://snapdeploy.dev/state-of-free-hosting
