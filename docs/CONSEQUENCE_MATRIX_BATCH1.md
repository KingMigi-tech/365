# Consequence matrix — Batch 1 (playable)

## A01 The Last Hundred

| Choice | Immediate | Persistent | Delayed |
|---|---|---|---|
| Top up phone −$15 | Cash −15 | `has_phone_credit=true`, path=phone | Enables A02 courier |
| Buy basics −$22 | Cash −22 | `stocked_kitchen`, no phone | Blocks courier; energy + |
| Pawn radio +$35 | Cash +35 | `pawned_radio`, rep − | Liquidity now |
| Pay rent early −$75 | Cash −75 | `rent_cleared`, next bill +14d | Reputation + |
| Wait on rent | $0 | deferred bill in 2d | Pressure remains |
| Flyer loan +$40 | Cash +40, debt +40 | `flyer_loan`, repay bill $55 / 7d | E02 later |
| Sleep | energy + | complete A01 | schedule A02/B01 |
| Night scout | energy −, enterprise + | `saw_parcel_flyer` | schedule C01 |

## A02 Bus Pass

| Choice | Immediate | Persistent | Delayed |
|---|---|---|---|
| Weekly pass −$18 | Cash −18 | `has_bus_pass` | Better access |
| Day fare −$4 | Cash −4 | single-day transit | Leakage |
| Walk 3h | Hours/energy − | walk flag | May miss gigs |
| Courier +$28 | Income (needs phone) | employment gig | — |
| Sorting +$12 | Income | employment gig | — |
| Skip work | energy + | no pay | clocks tick |

## B01 Warehouse

| Choice | Immediate | Persistent | Delayed |
|---|---|---|---|
| Contract | +$35 advance, employed | `evenings_locked`, income 420 | C01 harder alone |
| On-call | +$15, gig | flexible evenings | C01 easier |
| Walk away | $0 | no job | pressure |
| Safety gear −$20 | Cash −20 | gear flag | energy protect |
| Booklet −$8 | Cash −8 | literacy + | schedule D01 |

## C01 Side Stall

| Choice | Immediate | Persistent | Delayed |
|---|---|---|---|
| Full stack −$42 | Fees+inventory | business owned | sales node |
| Hire friend −$52 | +labour cost | works if evenings locked | sales node |
| Skip | $0 | no business | D01 later |
| Premium/fair/clearance | Different revenue | sales flag | — |
| Save $20 / keep liquid | Transfer or not | buffer flag | schedule D01 |

## D01 First Virtual Share

| Choice | Immediate | Persistent | Delayed |
|---|---|---|---|
| Study 2h | Skills + | `ready_for_lab` | — |
| Allocate $15 | Cash −15 paper | position flag | dip reaction |
| Allocate $60 | Cash −60 | `liquidity_stress` | dip reaction |
| Hold / exit / chase | Distinct cash/skills | reaction flag | complete → E01 sched |
