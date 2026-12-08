# AI Mentor roadmap

Source of truth for Mentor module numbering. Aligns with `docs/AI_MENTOR_ARCHITECTURE.md`, Stage C, M1/M2 product docs and the M9.0 baseline (`docs/mentor-baseline.md`). Founder approval is required before merge or deploy of any module.

| Module | Name | Status | Goal |
| --- | --- | --- | --- |
| M0 | Architecture and offline foundation | Done | Knowledge, retrieval, extractive tutor, read-only game context |
| M1 | Product surfaces | Done | Academy, Lab and Life Mentor UI; session-only chat; Live fail-closed |
| M2 | Secure online teaching | Open PR | Session, quota, kill switch, labeled Live answers — not merged or activated |
| M8 | Video research spike | Done | Separate content-ops pipeline design; no learner traffic through video tools |
| M9.0 | Mentor baseline | Done on branch | Audit, submission fixes, metrics, architecture recommendations |
| M9.1 | Persistent learner memory | Done on branch | Opt-in durable structured memory; inspect, correct, delete, export; relevant retrieval only |
| **M9.2** | **Retrieval-augmented generation** | **This module** | Expandable knowledge corpus, chunking, hybrid retrieval, citations, versioning, approval |
| M9.3 | Account-backed sync | Not started | Verified identity, server store (DO/D1), RLS isolation, erasure of backups |
| M9.4 | Web research | Not started | Approved-domain `CurrentFactsSearch` with separate `live_web` evidence |
| M9.5 | Live activation | Not started | Merge M2, reconcile secrets, budgeted pilot, Live baseline metrics |

## M9.2 scope

- Begin with published Academy lessons and founder-approved trading education only.
- Document ingestion, semantic text chunking, local embeddings (provider seam for later), hybrid vector + keyword retrieval, relevance ranking, source metadata and citations.
- Knowledge deduplication by content digest, versioning, source deletion/reindexing, and human approval before external knowledge is searchable.
- Keep general knowledge separate from personal learner memory (M9.1).
- Before answering, retrieve the strongest educational evidence and combine it with a bounded relevant memory subset.
- When evidence is weak or missing, abstain rather than invent.
- Minimize token use with a hard chunk count and token budget.
- No live web or YouTube research (M9.4 / M8 pipeline).
- Stop before M9.3. No merge or deploy without founder approval.
