# The Journey — product north star (working brand)

Public-facing working name for the **get-and-stay-rich life simulation**. Internal code and storage remain `miguel365.*` until a tested migration.

Vision: every real-world money arena the rich use — work, business, markets, banks, taxes, philanthropy, **casinos/betting**, and more — enters the world weekly as an honest system on one ledger. See `docs/WEEKLY_COLLAB.md`.

## Verified in repo (this branch)

- Sprint 0 foundation: snapshot stability, PracticePanel multi-question gates, quiz retry, XP idempotency, empty guest productFeedback, import validation — unit tests green.
- **Life Engine** `src/domain/life` — scenarios, integer-cent ledger, idempotent day advance, curated early events (see `docs/LIFE_ENGINE_DESIGN.md`).
- **`/world`** — `$10 Start` + `New Professional`, goals + next bill, story branches, explanations, ledger, **versioned export/import** (`miguel365.world.backup`).
- Academy (`/`, `/learn/*`, `/progress`) and Market Lab (`/lab`) routes preserved; world time ≠ learning day.

## Not claimed done

- Full 30-day chapter, business P&L, real jurisdiction taxes, cloud sync, rename of GitHub/hosting, production deploy of this branch.

## Time model

| Clock | Advances when |
|---|---|
| Real-world streak | TZ-aware consecutive study days (existing progress) |
| Academy / 365 | Mastery unlocks (existing curriculum) |
| Simulated world day | Only `applyLifeAction` / Continue Day |

## Narrative (batch 1)

- Catalogue of 50 + 5 playable Connected Lives stories — see `docs/NARRATIVE_BATCH1_REPORT.md`
- **Not deployed** until founder playtest approval

## Next vertical slices

Follow the [current Journey priorities](JOURNEY_CONTINUITY.md#current-implementation-and-next-work). Review the five existing Connected Lives stories before expanding. Legacy event and bill-settlement polish, fictional tax day, Academy concept links and an optional isolated Market Lab training flag remain future ideas.
