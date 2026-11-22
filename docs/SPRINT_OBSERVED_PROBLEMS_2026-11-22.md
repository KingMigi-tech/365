# Observed code problems — Miguel 365 (pre-implementation)

Source: repo inspection + `docs/AUDIT_2026-11-22.md`. File `Miguel_365_Repository_Audit_2026-11-22.md` was **not found** in the workspace; used `docs/AUDIT_2026-11-22.md` instead.

## Phase 1 — State reliability
| Problem | Files |
|---|---|
| Snapshot stability is cached but lacks a **regression test** that `readStore()` is referentially equal across rerenders without writes | `local-store.ts`, `use-store.ts` |
| No **cross-tab** sync (`storage` event) — other tabs keep stale in-memory cache | `local-store.ts` |
| Parse failures in `loadFromStorage` can **replace** store with a fresh default (risk of silent progress loss) | `local-store.ts` |

## Phase 2 — Honest practice / quiz
| Problem | Files |
|---|---|
| `compare` / `sort` / `identify` call `onSolved()` after **one** correct sub-answer — remaining rows skip | `PracticePanel.tsx` |
| Shared single `msg` feedback; no per-row tracking | `PracticePanel.tsx` |
| Practice/quiz local state not reset when switching lessons (stale answers) | `PracticePanel.tsx`, `QuizCard.tsx`, `DayLessonClient.tsx` |
| Failed quiz shows text only — **no in-page Retry**; score summary weak | `QuizCard.tsx` |

## Phase 3 — Progress integrity
| Problem | Files |
|---|---|
| Streak uses **UTC calendar date** (`toISOString().slice(0,10)`), ignores learner timezone; no adjacency/gap rules | `service.ts` (`submitReflection`) |
| XP awards on every teach/practice/quiz/reflect call — **not idempotent** (replayable XP farming) | `service.ts` |
| Import trusts `JSON.parse` + `version === 1` only — no schema validation; corrupt data can wipe store | `local-store.ts` |
| Every **new** guest store seeds Tester #001 findings into `productFeedback` | `local-store.ts` `createDefaultStore` |
| Day 7 copy / `requiresJournalOnComplete` implies **both** journals; product feedback should stay optional | `day-07.ts`, `DayLessonClient.tsx` |

## Phase 4 — Visual learning
| Problem | Files |
|---|---|
| Day 4 chart is inspectable but practice is **text MCQ**, not chart-driven answers | `day-04.ts`, `EducationalLineChart.tsx`, `PracticePanel.tsx` |
| Day 6 OHLC lab is mostly gate + walkthrough — no **builder** enforcing invariant | `LabClient.tsx`, `day-06.ts` |

## Phase 5 — Release verification
| Problem | Files |
|---|---|
| No Playwright E2E; README still says “Built locally — not claimed deployed” despite verified CF deploy | `README.md`, `package.json`, missing `e2e/`, CI |
| Vitest config excludes `.tsx` component tests by default pattern | `vitest.config.ts` |

## Out of scope this sprint
Auth/Supabase RLS, real market data, brokerage, multi-language, billing.
