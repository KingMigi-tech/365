# Visual Direction v2 — Cinematic Ledger

**Status:** **Approved** (2026-11-24). Geometric “Ledger Peeps” SVG is rejected as final art.

## Target look

Premium, cinematic, **semi-realistic 2D** narrative-game art with **subtle 2.5D depth/motion**:

- Expressive characters with natural anatomy, clothing, and body language
- Environments with furniture, texture, depth, and motivated lighting
- Soft film grade: warm practical lamps + cool window light; muted ochre / dusty teal / ink
- Subtle paint grain — not plastic, glossy, generic AI polish
- CSS motion: camera drift, lamp flicker, optional rain, city twinkle (respects reduced-motion)
- Environmental storytelling carries money stress; **no** in-world HUD props (“$80” floating signs)
- Benchmark: polished indie narrative game — not vector cartoons or code-drawn peeps

## Polished demo (awaiting your review)

**URL:** `/world/demo` (also on Cloudflare from a prior ship — say if you want it rolled back)  
Opening + **two** outcomes (phone vs food). Motion: parallax, breathe, blink shutter, lamp, rain.

| Req | Status |
|---|---|
| 1 Consistent expressive character | Met (same protagonist across 3 plates) |
| 2 Atmospheric environments | Met |
| 3 Recognisable across stories | Met for A01 demo; A02+ not plated yet |
| 4 Consequences via room/lighting | Met (phone glow vs groceries) |
| 5 Subtle motion | Met (CSS 2.5D; not full sprite blink layers) |
| 6 No geometric SVG finals | Met in demo / Life fallback is portrait |
| 7 Generated plates, not code-drawn peeps | Met |
| 8 Mobile-friendly motion | Met (transform/opacity + reduced-motion) |
| 9 State-driven plate selection | Met (catalogue + demo beats) |
| 10 Keep sim / branching | Met (demo is visual; Life engine unchanged) |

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

### Character bible — A01 + A02 (locked assets)

| ID | Asset | Stories |
|---|---|---|
| `player_default` | `characters/player-portrait.jpg` (user-supplied) + `player-sheet.jpg` | A01, A02 |
| `npc_pawn_broker` | `characters/npc-pawn-broker.jpg` | A01 |
| `npc_strip_supervisor` | `characters/npc-strip-supervisor.jpg` | A02 |
| `npc_collector_cousin` | `characters/npc-collector-cousin.jpg` | A02 |

Review: `/world/characters` · Registry: `src/domain/life/visual/characters.ts`

Player DNA (from your portrait): short rounded afro + taper fade; neat beard/mustache; stud earring; olive crew-neck in scenes; expressions on sheet.

### Environment bible — room share (scene plate only so far)

- Worn wallpaper, thrift furniture, warm desk lamp + cool dusk window
- Rent stress via fridge note, bills, sparse cupboard — never via painted HUD money
- **More environments deferred** until characters are approved

## Continuity rules

- Fixed character DNA before new scene plates
- Location variants are discrete approved plates, keyed to `LifeState` flags
- Generation stays offline; runtime only serves approved files
- Do **not** vendor third-party character repos

## Next (only when asked)

- Approve these four character assets
- Then environment plates for A01/A02 beats using the same faces
- No geometric SVG as final presentation
