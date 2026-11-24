# Journey Visual Engine

Lightweight, catalogue-driven scene composition for Connected Lives. **Money and story logic never generate images.**

## Art direction — Ledger Peeps

- Flat documentary peeps: soft paper walls, teal window light, ink outlines
- One fixed player character kit (`player_default`) across all stories
- Environments change via **approved discrete layers**, not regenerated faces/rooms
- No photoreal skin, no AI at playtime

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
