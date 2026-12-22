# 0007. Gemini document understanding instead of an OCR engine (demo only)

- **Status:** Accepted (to be confirmed by the M11 spike)
- **Date:** 2026-12-22

## Context
Running Tesseract locally violates ADR 0001; running it on Render's 512 MB instance is slow. Hosted OCR options were evaluated (checked 22 Dec 2026): OCR.space free (1 MB, 3 pages, another third party), Google Cloud Vision / Azure Document Intelligence / AWS Textract (card required).

## Decision
In the demo, send the PDF or image directly to Gemini (Flash-Lite by default) in **one** request that returns classification, fields with evidence quotes, and page text when no text layer exists, constrained by a JSON schema and validated in Go. Born-digital PDFs also get a text layer extracted locally in Go (no third party), used for search and evidence verification in both environments.

## Consequences
- No OCR engine anywhere; no extra service.
- Scans and photos can't be OCR'd in the personal env.
- Evidence verification for images relies on the model's own transcription, so the UI flags it.
- If the M11 spike shows Flash-Lite is insufficient: higher media resolution, Gemma via the same API, or Flash for hard cases.
