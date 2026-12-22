# 0006. Postgres full-text search before embeddings; simplicity rule

- **Status:** Accepted
- **Date:** 2026-12-22

## Context
Q&A needs retrieval over a product's documents. A product typically has 2–6 documents. Embeddings add a model dependency, quota use, dimension/version management, and pgvector tuning.

## Decision
Retrieval uses Postgres FTS (`tsvector`, `websearch_to_tsquery`, `ts_rank_cd`) over page-aware chunks, always scoped to one product of one user, behind a `Retriever` interface. **Simplicity rule:** no vector DBs, embeddings, autonomous agents or orchestration frameworks unless the eval set shows a measurable need; adding one requires a new ADR with the eval numbers.

## Consequences
- Zero extra cost or quota; deterministic and easy to test.
- Weaker on paraphrased questions ("waterproof" vs "IP68"). Measured by retrieval evals in M15 and mitigated with query expansion via synonyms if needed.
