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
| **M9.3** | **Web research and source verification** | **This module** | Need detection, allowlisted retrieval, credibility, cross-check, cited live_web, approval-gated proposals |
| M9.4 | Account-backed sync | Not started | Verified identity, server store (DO/D1), RLS isolation, erasure of backups |
| M9.5 | Token budget and resources | Done on branch | Central usage ledger, reservations, warnings, dashboard; no secret exposure |
| M9.6 | Live activation | Not started | Merge M2, reconcile secrets, budgeted pilot against M9.5 ledger, Live baseline metrics |

## M9.3 scope

- Decide whether a question is answerable from authored knowledge or needs external research.
- When research runs: focused query → provider retrieve → credibility → extract → cross-check → cited answer → pending knowledge proposals.
- Prefer regulators, exchanges, official docs, academic and credible education hosts.
- Store URLs, publication/retrieval dates, excerpts and verification status; treat all web text as untrusted.
- Guard prompt injection, malicious URLs, SSRF, excessive tool calls and unbounded loops.
- Require human approval before researched knowledge becomes permanently searchable.
- Meter research through the M9.5 budget (`researchEnabled` / `MENTOR_RESEARCH_ENABLED`).
- No merge or deploy without founder approval. No production search vendor activation by default.
