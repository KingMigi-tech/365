# Task 8 report — character animation asset production

28 November 2026. Branch `journey/ep01-character-animation-assets`.

## Completed movement (real)

| Item | Notes |
|---|---|
| Task 7 blink study | Preserved; not rebuilt |
| Blink frame extracts | `blink-open/half/closed-v1.png` from `player-blink-v1` sheet |
| Track architecture | Blink / environment / fallback **active**; others gated off |
| Frame inspector | Side-by-side inventory + eye-patch registration guide |
| Environment rain | Unchanged Task 7 glass-pane rain |

## Missing drawings (not invented)

- Seated character matte with true alpha on 1672×941
- Breathing rest / inhale / exhale
- Gaze 01–05
- Head 01–05
- Worried expression package

## Unapproved / provisional / rejected

| Asset | Status |
|---|---|
| Blink extracts + room clean | Review-only, unapproved |
| `foreground-table-v1.png` | Provisional chroma-key attempt — **inactive** |
| `seated-character-v1-attempt.jpg` | **Rejected** (no alpha, wrong canvas) |
| Locked phone/food/pawn plates | Untouched |

## Spec & inventory

- [EPISODE_CHARACTER_ANIMATION_SPEC.md](../EPISODE_CHARACTER_ANIMATION_SPEC.md)
- `scripts/art/episode01-animation-manifest.json`
- Validate: `node scripts/art/validate-animation-assets.mjs`

## Honest generation note

Image generation was available. Two attempts were saved for provenance. Neither produced registered, production-ready anatomical acting frames. Missing packages remain marked missing.
