# Mentor M9.2 — Retrieval-augmented generation

Branch `feat/mentor-m9-2-rag`. Follows `docs/AI_MENTOR_ROADMAP.md`. Stops before M9.3. Not merged or deployed. No live web or YouTube research.

## Architecture

```mermaid
flowchart LR
  A[Academy lessons] --> B[Document ingest]
  C[Founder-approved education] --> D[Pending approval]
  D -->|human approve| B
  B --> E[Semantic chunking]
  E --> F[Local hash embeddings]
  E --> G[Keyword index]
  F --> H[Hybrid retrieve]
  G --> H
  H --> I[Top-k chunks under token budget]
  J[Opt-in learner memory] --> K[Bounded memory hints]
  I --> L[Extractive tutor]
  K --> L
  L --> M[Cited answer or abstain]
```

General knowledge lives in `KnowledgeCorpus`. Personal memory stays in M9.1 storage. They never share a database and are labeled separately in the response.

### Ingestion and approval

| Source | Kind | Searchable when |
| --- | --- | --- |
| Published Academy days 1–7 | `academy` | Immediately after ingest (authored curriculum) |
| External trading education upload | `approved_education` | Only after `approve(reviewer, …)` |

Pending, rejected and withdrawn documents are excluded from retrieval. Withdrawal and delete remove chunks from the index; `reindex()` rebuilds embeddings.

### Chunking and embeddings

- Authored passages stay whole when short; longer text splits on paragraphs/sentences with overlap.
- `EmbeddingProvider` seam supports future remote models. Shipping adapter: deterministic `local-hash-v1` (no network, no paid tokens).
- Keyword path uses stemming, stop-words and curriculum aliases (candle ↔ candlestick).

### Retrieval policy

1. Explicit Academy lesson context pins the lesson.
2. Explicit follow-up **buttons** keep the current lesson.
3. Typed questions always search; inferred style phrases (“explain like I’m 10”) do not count as button follow-ups.
4. Vague follow-ups (“tell me more”) keep the current lesson when no content terms remain.
5. Weak matches (for example single-term “interest” → bond lesson) abstain.
6. At most 3 chunks and ~700 tokens of knowledge evidence; memory remains capped at 8 relevant records.

### Token minimization

- Chunk token estimates gate the budget.
- One primary document is preferred per answer set.
- Offline extractive tutor still uses zero model tokens; the budget protects future Live calls.

## Files

- `src/lib/mentor/rag/*` — tokenize, chunking, embeddings, schema, corpus, bootstrap, tests
- `src/lib/mentor/retrieval.ts` — stricter lexical scoring + lexical-led hybrid fusion
- `src/lib/mentor/offline-session.ts` — RAG topic resolution, memory + uncertainty notes
- `docs/AI_MENTOR_ROADMAP.md` — M9.2 marked in progress/done on branch

## Deferred M9.0 retrieval regressions

The skipped M9.0 review cases are **enabled and passing** on this branch: stock topic switch, candlestick + simplify, budget abstention, compound-interest abstention.

## Explicit non-goals

- Live web search and YouTube research
- Paid embedding providers or Vectorize bindings
- Account-backed knowledge sync (M9.3)
- M9.1 acceptance remediations (still open; their red suites remain skipped)

## Verification

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| Unit tests | 199 passed, 39 skipped (open M9.1 acceptance remediations) |
| `npm run build` | Pass |
| Mentor browser tests (`e2e/mentor-m1.spec.ts`) | 16 passed (desktop + mobile) |

Founder approval is required before merge or deploy.
