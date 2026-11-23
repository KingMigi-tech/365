# Catalogue of 50 stories

Source of truth for IDs/titles also lives in `src/domain/life/narrative/catalogue.ts`.

**Playable now (batch 1):** A01, A02, B01, C01, D01.

## Category A — Survival (10)

| ID | Title | Playable |
|---|---|---|
| A01 | The Last Hundred | yes |
| A02 | The Bus Pass Dilemma | yes |
| A03 | The Shared Fridge | no |
| A04 | Lights Out Notice | no |
| A05 | Clinic Copay | no |
| A06 | Laundry or Interview Shirt | no |
| A07 | The Broken Phone Screen | no |
| A08 | Community Pantry Pride | no |
| A09 | Mattress Money | no |
| A10 | Three Days of Rice | no |

## Category B — Employment (8)

| ID | Title | Playable |
|---|---|---|
| B01 | The Warehouse Offer | yes |
| B02 | The Interview Bus | no |
| B03 | Gig App Onboarding | no |
| B04 | Promotion or Peace | no |
| B05 | Laid Off Tuesday | no |
| B06 | Certificate Course | no |
| B07 | Freelance Client Creep | no |
| B08 | Union Flyer | no |

## Category C — Entrepreneurship (8)

| ID | Title | Playable |
|---|---|---|
| C01 | The Side Stall | yes |
| C02 | Supplier Terms | no |
| C03 | First Hire Hourly | no |
| C04 | Competitor Undercut | no |
| C05 | Lease the Corner | no |
| C06 | Business Loan Soft Offer | no |
| C07 | Quiet Month | no |
| C08 | Sell or Scale | no |

## Category D — Trading / Investing (8)

| ID | Title | Playable |
|---|---|---|
| D01 | The First Virtual Share | yes |
| D02 | Headline Whiplash | no |
| D03 | ETF vs Single Name | no |
| D04 | Margin Mirage | no |
| D05 | Dividend Daydream | no |
| D06 | Panic Friday | no |
| D07 | Friends’ Hot Tip | no |
| D08 | Long Horizon Letter | no |

## Category E — Banking / Debt / Taxes (6)

| ID | Title | Playable |
|---|---|---|
| E01 | First Savings Account | no |
| E02 | Flyer Loan Fallout | no |
| E03 | Withholding Surprise | no |
| E04 | Estimated Tax Scratchpad | no |
| E05 | Business Receipts Box | no |
| E06 | Fictional Filing Day | no |

## Category F — Family / Life events (5)

| ID | Title | Playable |
|---|---|---|
| F01 | Sibling Asks for Help | no |
| F02 | Care Shift Swap | no |
| F03 | Wedding Envelope | no |
| F04 | School Fee Letter | no |
| F05 | Inheritance Envelope | no |

## Category G — Macro / Global (5)

| ID | Title | Playable |
|---|---|---|
| G01 | Inflation at the Till | no |
| G02 | Hiring Freeze Citywide | no |
| G03 | Fuel Spike Week | no |
| G04 | Supply Delay | no |
| G05 | Market Shock Morning | no |

## Dependency sketch (batch 1)

```
A01 → A02 → B01 → C01 → D01
 A01 ────────↗     ↗
 A01 ──scout──→ C01
 B01 booklet ──→ D01
 C01 ──────────→ D01
 D01 ──sched──→ E01 (catalogue only)
```
