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

## Locked hero plate

**ID:** `a01-room-rent-worry`  
**Beat:** Player in a modest apartment, worried about upcoming rent.  
**Asset:** `public/journey-art/scenes/a01-room-rent-worry.jpg`  
**Live:** https://miguel-365.miguel365.workers.dev/world/art-review

### Character bible (from approved plate)

- Young adult; dark hair pulled back, loose strands
- Olive / muted green oversized hoodie, blue jeans
- Natural proportions; worried / tired expression language
- Keep this DNA across later scenes unless a story explicitly changes wardrobe

### Environment bible — room share

- Worn wallpaper, thrift furniture, warm desk lamp + cool dusk window
- Rent stress via fridge note, bills, sparse cupboard — never via painted HUD money

## Continuity rules

- Fixed character DNA sheet before any second scene
- Location variants are discrete approved plates, keyed to `LifeState` flags
- Generation stays offline; runtime only serves approved files

## Next (only when asked)

- Consequence variants of this room (phone / food / pawn)
- Matching plates for later stories — not bulk 50-story generation
- No return to geometric SVG as final presentation
