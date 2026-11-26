# Narrative Architecture — The Journey

## Role

The **Narrative Systems layer** sits on top of the Financial Life Engine (`src/domain/life`). It does not replace Academy (`miguel365.v1`) or Market Lab (`miguel365.marketlab.v1`).

## How a turn works

1. Player faces an `ActiveEvent` (title, body, choices).
2. For **Connected Lives**, that event is **projected** from the active story node (`projectNarrativeEvent`).
3. Choosing a choice runs `applyNarrativeChoice` → `applyNarrativeEffects` (ledger postings, flags, skills, debt, schedules).
4. World day advances via existing `applyLifeAction` / `tickWorldDay` (idempotent `requestId`).
5. `processPendingStories` may start the next eligible playable story.

Legacy scenarios (`ten_dollar_start`, `new_professional`) still use curated `events.ts` day cards.

## Money truth

- Integer cents only; auditable `LedgerEntry` rows.
- Debt tracked on `player.debtMinor` with `debt_draw` / `debt_repay` categories.
- No silent money: every cash change is a ledger line.

## Content model

| Layer | Location |
|---|---|
| Schema | `narrative/schema.ts` |
| Catalogue (50) | `narrative/catalogue.ts` + `docs/STORY_CATALOGUE_50.md` |
| Playable graphs (5) | `narrative/stories/*.ts` |
| Runtime | `narrative/runtime.ts`, `apply.ts`, `eligibility.ts` |

## Intertwining

Stories schedule each other (`schedule_story`) and gate choices with `storyFlags`, cash, debt, employment, and `completedStories`. Two players with the same $100 diverge because flags and balances differ — not because of renamed text.

## Batch rule

Catalogue = 50. Playable runtime = 5 until you approve expansion. Marked `playable: false` in catalogue are designed, not wired.
