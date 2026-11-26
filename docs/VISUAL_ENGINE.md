# Journey Visual Engine

Current episode implementation (25 November 2026): [audit](EPISODE_PLAYER_AUDIT.md) and [proof](EPISODE_PROOF.md). Gameplay uses the historically approved opening/phone/food set only; new sprite/background/pawn edits are review-only. The legacy CSS named breathe/blink is not character animation. The episode's separate review route uses actual drawn eyelid frames. No new art approval is implied.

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
| `src/components/world/visual/CinematicSceneFrame.tsx` | Gameplay plate and separate HUD |
| `src/components/world/visual/PortraitFallback.tsx` | Gameplay presentation for resolved bindings without a plate |
| `src/components/world/visual/SceneStage.tsx` | Retired SVG compositor |
| `public/journey-art/LICENSE.md` | Art provenance and license notes |

Resolver reads `narrative.activeStoryId`, `nodeId`, and `player.storyFlags`. It does not call the ledger.

## Prototype scope

Scene bindings cover two stories:

| Story | Location | Decision visuals |
|---|---|---|
| **A01** — The Last Hundred | `room_share_evening` | Illustrated opening, phone and food. Pawn and close use the portrait fallback. |
| **A02** — Bus Pass Dilemma | `bus_turnstile_morning` | Fare, walking and work details are represented in bindings. Bound beats use the portrait fallback. |

Same `player_default` character kit across both.

## Asset formats

Current gameplay plates are static JPEGs under `public/journey-art/scenes/`. See the [character and environment references](JOURNEY_VISUAL_CONTINUITY.md) for continuity rules and missing plates.

## Licensing

Do not vendor PeepStudio, TaleWeaver, Continuity, or Kenney packs into the app without an explicit license check-in. Techniques (modular DNA, offline bake, manifests) are inspiration only.
