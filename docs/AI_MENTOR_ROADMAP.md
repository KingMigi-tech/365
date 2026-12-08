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
| M9.3 | Web research and source verification | Done on branch | Need detection, allowlisted retrieval, credibility, cross-check, cited live_web, approval-gated proposals |
| M9.4 | YouTube and multimodal research | Done on branch | Investigate `/watch`; provider-independent authorized video research; transcript≠visual; approval-gated storage |
| M9.5 | Token budget and resources | Done on branch | Central usage ledger, reservations, warnings, dashboard; no secret exposure |
| **M9.6** | **Evaluation and continuous improvement** | **This module** | Frozen benchmark, feedback→verified corrections, eval runner, improvement dashboard |
| M9.7 | Account-backed sync | Not started | Verified identity, server store (DO/D1), RLS isolation, erasure of backups |
| M9.8 | Live activation | Not started | Merge M2, reconcile secrets, budgeted pilot against M9.5 ledger, Live baseline metrics |

## M9.6 scope

- Frozen baseline id `baseline-m9.0-offline-extractive-v1` with versioned `eval-v1` subjects and holdouts.
- Categories covering trading, math, concepts, memory, retrieval, verification, reasoning, teaching, uncertainty, tokens and security/privacy.
- Feedback system that proposes corrections requiring verification; holdouts cannot enter knowledge.
- Runner comparing baseline vs later versions under equivalent Lab configuration.
- Dashboard for accuracy, holdout, citations, latency and tokens over time.
- Distinguish memory/knowledge/prompt/tool/config/API usage from genuine model training.
- No merge or deploy without founder approval.
