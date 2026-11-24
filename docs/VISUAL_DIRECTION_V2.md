# Visual Direction v2 — Cinematic Ledger

**Status:** **Approved** (2026-11-24). Geometric “Ledger Peeps” SVG is rejected as final art.

## Target look

Premium, cinematic, **semi-realistic 2D illustrated** narrative-game art:

- Expressive characters with natural anatomy, clothing, and body language
- Environments with furniture, texture, depth, and motivated lighting
- Soft film grade: warm practical lamps + cool window light; muted ochre / dusty teal / ink
- Subtle paint grain — not plastic, glossy, generic AI polish
- Environmental storytelling carries money stress; **no** in-world HUD props (“$80” floating signs)

## Separation of layers

| Layer | Content |
|---|---|
| **World plate** | Illustrated scene only (characters, rooms, props that belong in the fiction) |
| **Game UI** | Cash, debt, day, choices — polished overlays *outside* the painting |

## Review scene (only)

**ID:** `a01-room-rent-worry`  
**Beat:** Player in a modest apartment, worried about upcoming rent.  
**Asset:** `public/journey-art/scenes/a01-room-rent-worry.png`  
**Preview:** `/world/art-review` (local) — not for production deploy until approved.

## Continuity rules (unchanged intent)

- Fixed character DNA sheet (face, hair, wardrobe) before any second scene
- Location variants are discrete approved plates, keyed to `LifeState` flags
- Generation stays offline; runtime only serves approved files

## Explicitly out of scope until approval

- Other stories’ plates
- Cloudflare deploy of this art pass
- Returning to geometric SVG as final presentation
