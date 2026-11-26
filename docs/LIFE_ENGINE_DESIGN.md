# Financial Life Engine — technical design (v0.1)

Independent of the Academy progress store (`miguel365.v1`) and Market Lab (`miguel365.marketlab.v1`).

## Separation of clocks

| Clock | Store | Advances when |
|---|---|---|
| Academy / 365 Challenge | `miguel365.v1` | Lesson mastery |
| Market Lab scenario | `miguel365.marketlab.v1` | Reveal next session |
| Simulated world day | `miguel365.world.v1` | `applyLifeAction` only |

Closing the browser never advances world day.

## Core types (`src/domain/life`)

- `LifeState` — world + player + ledger + active event + explanations
- `LedgerEntry` — integer minor units, debit/credit accounts, idempotency key
- `LifeAction` — `choose` | `continue_day` with `requestId`

## Determinism

`createInitialLifeState({ scenarioId, seed })` + ordered `requestId`s → reproducible cash and day. Macro fuel index uses seeded pseudo-random from `seed + day`.

## Money rules

- Integer cents only (`MoneyMinor`)
- No negative cash without an explicit credit facility (MVP: reject)
- Duplicate `requestId` → no-op (no double day / double pay)
- Balances derived from ledger (`cashFromLedger` / `savingsFromLedger`)

## Backup envelope

```json
{
  "format": "miguel365.world.backup",
  "formatVersion": 1,
  "exportedAt": "ISO-8601",
  "life": { "...LifeState" }
}
```

Import validates version, seed, ledger array, integer cash. Does not touch Academy or Market Lab keys.

## Saved lives (26 November 2026)

The active life still uses `miguel365.world.v1`. Explicit scenario switching archives its raw save at `miguel365.world.v1.slot.<scenarioId>` before activating the requested scenario's saved state, or creating its initial engine state. Both writes must succeed before the UI navigates. If the second write fails, the active state remains intact and the archive is an additional recovery copy. Corrupt active or target saves block switching. Clearing the active life also clears its archive, preventing accidental resurrection. Existing single-life backup exports/imports remain compatible and apply to the active life only. Inactive slots are device-local; export each life separately for off-device recovery.

## UI surface

`/world` — scenario select → story card → consequences → ledger → export/import/reset.

## Out of scope for this slice

30-day chapter completion, real jurisdiction tax modules, business P&L depth, cloud sync, repo rename.
