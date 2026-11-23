# BACKLOG

| ID | Item | Impact | Complexity | State | Dependencies | Acceptance |
|---|---|---|---|---|---|---|
| B-001 | Phase 1 Days 1–7 vertical slice | high | high | Built locally | — | Lesson gates + journals + tests pass |
| B-002 | Playwright critical path | high | medium | Partial (Day1 + Market Lab) | B-001 | Guest completes Day 1 E2E |
| B-003 | Auth + guest migrate to Supabase | high | high | Planned | Supabase project | RLS verified |
| B-004 | Days 8–14 authored content | high | high | Planned | B-001 | Same lesson quality rubric |
| B-005 | Line chart sandbox lab | high | medium | Built (Market Lab Explorer) | B-001 | Axes labelled; fictional data |
| B-006 | OHLC candle builder | high | medium | Built (gated in /lab) | B-005 | Invariant enforced |
| B-007 | Fictional paper simulator mode 1 | high | high | Partial (orders gated L3) | B-005 | Deterministic fills; no real money |
| B-011 | Market Lab Level 2–5 UX polish | high | high | Planned | B-007 | Detective / risk / replay flows |
| B-012 | Server-side scenario seeds + RLS | high | high | Planned | Auth | No client-only future path for graded modes |
| B-008 | PWA service worker caching strategy | medium | medium | Planned | B-001 | Offline read of completed lessons |
| B-009 | Admin research board export | medium | medium | Planned | Auth | JSON/CSV/Markdown export |
| B-010 | Accessibility audit WCAG 2.2 AA | high | medium | Planned | UI freeze | Checklist + fixes |
| B-013 | The Journey Life Engine + /world slice | high | high | Built on branch (local) | B-001 | $10 start; day advance; ledger; tests |
| B-014 | Journey 30-day chapter | high | high | Planned | B-013 | 15–25 events; recap; mobile QA |
| B-015 | Journey brand migration plan | medium | medium | Planned | B-013 | Reversible; no silent key wipe |
