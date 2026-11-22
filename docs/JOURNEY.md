# The Journey — product north star (working brand)

Public-facing working name for the life + money simulation. Internal code and storage remain `miguel365.*` until a tested migration.

## Verified in repo (this branch)

- Sprint 0 foundation: snapshot stability, PracticePanel multi-question gates, quiz retry, XP idempotency, empty guest productFeedback — covered by existing unit tests (50+).
- **New:** Life Engine `src/domain/life` — scenarios, integer-cent ledger, idempotent day advance, curated early events.
- **New:** `/world` vertical slice — `$10 Start` + `New Professional`, story choices, “why did this happen?”, ledger inspect, `miguel365.world.v1` persistence.
- Academy (`/`, `/learn/*`, `/progress`) and Market Lab (`/lab`) routes preserved; world time ≠ learning day.

## Not claimed done

- Full 30-day chapter, business P&L, real jurisdiction taxes, cloud sync, rename of GitHub/hosting, production deploy of this branch.

## Time model

| Clock | Advances when |
|---|---|
| Real-world streak | TZ-aware consecutive study days (existing progress) |
| Academy / 365 | Mastery unlocks (existing curriculum) |
| Simulated world day | Only `applyLifeAction` / Continue Day |

## Next vertical slices

1. Days 4–10 events + bill settlement polish  
2. Simple business stub metrics  
3. Fictional tax day with transparent calc  
4. Wire Academy concept links from explanations  
5. Optional Market Lab training account flag (isolated from life cash)  
