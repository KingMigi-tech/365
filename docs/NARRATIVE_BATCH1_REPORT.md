# Batch 1 report — Narrative systems (do not deploy yet)

## Done

| Deliverable | Status |
|---|---|
| A. Narrative architecture | `docs/NARRATIVE_ARCHITECTURE.md` |
| B. Catalogue of 50 | `docs/STORY_CATALOGUE_50.md` + `catalogue.ts` (50 IDs, category quotas) |
| C. Structured story files | 5 playable TS graphs under `narrative/stories/` |
| D. Consequence matrix | `docs/CONSEQUENCE_MATRIX_BATCH1.md` |
| E. Dependency sketch | In catalogue doc |
| F. Playable demo (5) | A01, A02, B01, C01, D01 on scenario **Connected Lives** |
| G. Tests | `narrative.test.ts` + existing life engine/store tests (14 passing) |
| H. This report | |

## How to playtest (local)

1. Run `npm run dev`
2. Open **/world**
3. Choose **Connected Lives (Chapter 1)** — $100 start
4. Play choices; watch cash, debt, flags, completed beats
5. Classic **$10 Start** / **New Professional** still use the old day cards

## What works

- Distinct cash/debt/flag outcomes per choice (tested)
- Deterministic replay for same seed + choice sequence
- Stories schedule and unlock each other; evenings_locked changes C01 options
- Ledger + debt tracking; Academy/Market Lab untouched
- Save/export via existing world backup (migrates to v2)

## Incomplete (by design)

- 45 catalogue stories authored as entries only (`playable: false`)
- No Cloudflare deploy (per your stop gate)
- Full P&L, real-jurisdiction tax, and deep business sim still out of scope
- NW display subtracts `debtMinor` in UI; liabilities not yet full double-entry accounts

## Architectural watch-outs

- Narrative auto-pick is gated to `connected_lives` only (prevents leaking into $10 slice)
- Choice eligibility can leave a “wait” stub if cash too low — Continue Day / earn elsewhere needed
- Expanding to 50 playable needs more content files + balance passes, not a single mega-file

## Approval gate

After you playtest Connected Lives, say which batch of 10 to implement next (recommend E02 loan fallout + A03–A05 + B02).
