# Journey Visual Engine

Lightweight, catalogue-driven scene composition for Connected Lives. **Money and story logic never generate images.**

## Art direction — v2 Cinematic (**approved**)

See `docs/VISUAL_DIRECTION_V2.md`. Geometric SVG is rejected as final art.

- Illustrated plates (`imageSrc`) + UI chrome overlays
- Locked plate: `/world/art-review` · `public/journey-art/scenes/a01-room-rent-worry.jpg`
- **Geometric SVG `SceneStage` is retired from gameplay** — never show stick figures
- Missing plates use the locked player portrait fallback until a real scene exists

## Architecture

| Piece | Role |
|---|---|
| `src/domain/life/visual/types.ts` | Character / location / layer IDs, bindings |
| `src/domain/life/visual/catalogue.ts` | Approved scene bindings only |
| `src/domain/life/visual/resolve.ts` | Pure: `LifeState` → `ResolvedScene \| null` |
| `src/components/world/visual/SceneStage.tsx` | SVG layer compositor |
| `public/journey-art/LICENSE.md` | License notes for future static files |

Resolver reads `narrative.activeStoryId`, `nodeId`, and `player.storyFlags`. It does not call the ledger.

## Prototype scope

**Two stories only (deployed cap):**

| Story | Location | Decision visuals |
|---|---|---|
| **A01** — The Last Hundred | `room_share_evening` | phone / food / pawn layers |
| **A02** — Bus Pass Dilemma | `bus_turnstile_morning` | pass / single / walk → gate, bus, path; close shows work props |

Same `player_default` character kit across both.

## Asset formats

- **Now:** inline SVG layers (versioned in git) — approved prototype art
- **Later:** WebP/SVG under `public/journey-art/{characters,locations,layers}/` referenced by the same layer IDs

## Licensing

Do not vendor PeepStudio, TaleWeaver, Continuity, or Kenney packs into the app without an explicit license check-in. Techniques (modular DNA, offline bake, manifests) are inspiration only.
