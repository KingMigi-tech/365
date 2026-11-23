# Phase report — reliability / honesty / visuals sprint (2026-11-22)

## Pre-implementation summary
See `docs/SPRINT_OBSERVED_PROBLEMS_2026-11-22.md`. Note: requested file `Miguel_365_Repository_Audit_2026-11-22.md` was **not present**; used `docs/AUDIT_2026-11-22.md`.

## Phase 1 — State reliability
**Changed:** `local-store.ts`, `use-store.ts`, `snapshot.test.ts`, `types.ts` (`xpAwarded` field prep)
**Tests:** snapshot stability + storage event — **pass**
**Rollback:** revert those files; `miguel365.v1` key unchanged
**Limitations:** storage-event test simulates same-window event; real multi-tab not browser-automated here

## Phase 2 — Honest practice / quiz
**Changed:** `PracticePanel.tsx`, `QuizCard.tsx`, `PracticePanel.test.tsx`, `DayLessonClient.tsx` keys
**Tests:** Day 1 four comparisons + Day 4 three chart questions — **pass**
**Rollback:** restore previous PracticePanel/QuizCard
**Limitations:** React warning previously fixed via `queueMicrotask` for parent unlock

## Phase 3 — Protect progress
**Changed:** `streak.ts` + tests, `service.ts` idempotent XP, `schema.ts` Zod import, seeds removed from `createDefaultStore` / `seedInitialFindingsIfEmpty`, Day 7 copy, Progress import messaging, `xp.test.ts`
**Tests:** streak / schema / xp — **pass**
**Rollback:** revert service/schema/local-store seed behaviour
**Limitations:** existing learners who already have seeded findings keep them (not deleted)

## Phase 4 — Visual learning
**Changed:** `chart_identify` type, Day 4 curriculum, `InteractivePriceChart.tsx`, `OhlcCandleBuilder.tsx`, Lab wiring
**Tests:** PracticePanel Day 4 + OHLC invariant unit tests — **pass**
**Evidence:** component tests; Playwright chart specs added
**Limitations:** no live market data (intentional)

## Phase 5 — Verify releases
**Changed:** Playwright config + `e2e/*`, `.github/workflows/ci.yml`, README honesty, package scripts
**Unit locally:** `npm test` **35 pass**; `npm run typecheck` **pass**; `npm run lint` **pass**
**E2E (chromium, against `next start`):** **7 pass** — a11y smoke, Day 1 fail→retry→reflect→refresh, Day 4 chart, Day 6 OHLC builder, persistence
**Limitation:** `next dev` HMR can block hydration in Playwright on this machine — e2e uses production server
**Deploy claim:** README documents prior verified CF revision; **this code sprint was not re-deployed/re-verified on Workers**
**Rollback:** remove `e2e/`, workflow, restore README status text

## Learner data
Key remains `miguel365.v1`. Imports Zod-validated. Corrupt imports refuse overwrite.
