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
| M9.2 | Retrieval-augmented generation | Done on branch | Expandable knowledge corpus, chunking, hybrid retrieval, citations, versioning, approval |
| M9.3 | Account-backed sync | Not started | Verified identity, server store (DO/D1), RLS isolation, erasure of backups |
| M9.4 | Web research | Not started | Approved-domain `CurrentFactsSearch` with separate `live_web` evidence |
| **M9.5** | **Token budget and resources** | **This module** | Central usage ledger, reservations, warnings, dashboard; no secret exposure |
| M9.6 | Live activation | Not started | Merge M2, reconcile secrets, budgeted pilot against M9.5 ledger, Live baseline metrics |

## M9.5 scope

- Treat any stated allocation (including 9M) as unverified until an operator confirms provider quota rules and remaining balance.
- Centralize input/output/embedding/research metering, per-feature and per-conversation usage, daily/cumulative totals, remaining allocation and cache avoidance.
- Configurable budgets, atomic reservations, reconciliation, rate limits, context compression and research refusal until M9.4.
- Prefer smaller models for simple operations; never ship full conversations, documents or memory databases.
- Warn at 70% / 85% / 95%, enforce a hard cap, preserve an emergency reserve.
- Ship an in-app Mentor resource dashboard fed by a secret-free API.
- Stop before external research integration. No merge or deploy without founder approval.
