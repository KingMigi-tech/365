# AI Mentor roadmap

Source of truth for Mentor module numbering. Aligns with `docs/AI_MENTOR_ARCHITECTURE.md`, Stage C, M1/M2 product docs and the M9.0 baseline (`docs/mentor-baseline.md`). Founder approval is required before merge or deploy of any module.

| Module | Name | Status | Goal |
| --- | --- | --- | --- |
| M0 | Architecture and offline foundation | Done | Knowledge, retrieval, extractive tutor, read-only game context |
| M1 | Product surfaces | Done | Academy, Lab and Life Mentor UI; session-only chat; Live fail-closed |
| M2 | Secure online teaching | Open PR | Session, quota, kill switch, labeled Live answers — not merged or activated |
| M8 | Video research spike | Done | Separate content-ops pipeline design; no learner traffic through video tools |
| M9.0 | Mentor baseline | Done on branch | Audit, submission fixes, metrics, architecture recommendations |
| **M9.1** | **Persistent learner memory** | **This module** | Opt-in durable structured memory; inspect, correct, delete, export; relevant retrieval only |
| M9.2 | Retrieval quality | Not started | Stemming, retrieval test set, semantic seam activation plan |
| M9.3 | Account-backed sync | Not started | Verified identity, server store (DO/D1), RLS isolation, erasure of backups |
| M9.4 | Web research | Not started | Approved-domain `CurrentFactsSearch` with separate `live_web` evidence |
| M9.5 | Live activation | Not started | Merge M2, reconcile secrets, budgeted pilot, Live baseline metrics |

## M9.1 scope

- Separate **short-term** conversational context (in-panel messages) from **long-term** structured memory.
- Remember learning goals and preferences, mentor-observed lesson study, quiz-derived mastery and misconceptions, previous questions as digests, conversation digests, and explicit learner corrections.
- Do **not** store raw chat transcripts or personal finances. Do **not** write Academy, Lab or Life saves. Do **not** award XP or change ledgers.
- Every record carries provenance, confidence, subject identity and timestamps.
- Support contradiction handling (supersede), expiry, deduplication, inspect / correct / delete / export and full erasure on consent withdrawal.
- Retrieve only a bounded relevant subset for teaching — never the entire memory database.
- Use existing compatible infrastructure: local opt-in persistence with a store interface ready for later server sync. No new paid dependency, Durable Object or database binding in M9.1.
- Stop before M9.2. No merge or deploy without founder approval.
