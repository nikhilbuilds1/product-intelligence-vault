# Known limitations

Honest list of what this project does **not** guarantee. Update whenever a limitation is added or removed.

## Infrastructure (free tiers)
- **No automatic backups.** Supabase Free doesn't back up data. Use Settings → Export and keep your own copies of important documents.
- **Backend sleeps.** Render free services stop after 15 minutes without traffic; the first request takes ~1 minute.
- **Database pauses.** Supabase Free projects pause after ~7 days of inactivity and need a manual restore from the dashboard.
- **Monthly caps.** If Render's shared 750 instance-hours or 5 GB bandwidth run out, both APIs are suspended until the 1st of the next month.
- **No staging.** Development shares the demo database (only two free Supabase projects are available).
- **No uptime, security or reliability guarantees.** This is a personal project and public beta, not production software.

## AI
- **No AI in the personal environment.** Classification, extraction, explanations and Q&A are unavailable for real documents; manual entry and pattern-based suggestions only.
- **No OCR in the personal environment.** Scanned or photographed documents are stored but not text-searchable.
- **Demo AI quota is small and not guaranteed:** about 500 Gemini Flash-Lite requests/day shared by all visitors.
- **Sandbox limits:** 2 MB, 3 pages, 3 documents per user per day, deleted after 24 hours.
- **AI can be wrong.** Every proposal requires review. Values read from images can't be cross-checked against a text layer and are flagged.
- **Coverage answers are not advice.** The manufacturer or insurer decides claims.
- **Demo content is processed by Google's free Gemini API,** where Google may store it and humans may review it. Use fictional documents only.

## Product scope
- English documents only.
- One primary product per document.
- No email or push reminders; in-app only.
- Policy research is manual (paste an official URL); there's no automated web search.
- Import restores into an empty account only (no merging).

## Compliance
- India's DPDP Act and similar regulations haven't been assessed; required before any commercial launch.
