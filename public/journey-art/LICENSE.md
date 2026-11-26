# Journey art licenses

## Episode 01 review assets — 25 November 2026

These project-local reference edits were generated with the available built-in image tool, using the opening apartment and (for character edits) supplied portrait. Backend model/version was not exposed. No third-party art pack was imported. These assets are **not founder-approved**, and generation does not establish exclusive copyright. Exact prompts and reference/output hashes are in `scripts/art/episode01-prompts.json` and `episode01-manifest.json`.

| Path | Source / scope | Status |
| --- | --- | --- |
| `staging/episode01/player-blink-v1.png` | Reference-based transparent four-frame character sheet | Review only; registration/edge cleanup needed |
| `staging/episode01/apartment-clean-v1.png` | Opening reference with character/chair removed | Review only |
| `staging/episode01/pawn-v2.png` | Opening + portrait reference edit, changed acting | Review only; table phone was inadvertently removed |
| `staging/episode01/pawn-v3.png` | Pawn-v2 + opening reference edit restoring phone | **Founder approved 26 Nov 2026** — A01 pawn still only |
| `staging/episode01/phone-v2.png` | Opening + portrait reference edit, lit phone | **Founder approved 26 Nov 2026** — A01 phone still only |
| `staging/episode01/food-v2.png` | Opening + portrait reference edit, groceries | **Founder approved 26 Nov 2026** — A01 food still only |
| `scenes/a01-evening-phone-v2.jpg` | Optimized JPEG derivative of phone-v2 | Runtime gameplay plate |
| `scenes/a01-evening-food-v2.jpg` | Optimized JPEG derivative of food-v2 | Runtime gameplay plate |
| `scenes/a01-evening-pawn-v3.jpg` | Optimized JPEG derivative of pawn-v3 | Runtime gameplay plate |

Exact approval hashes and scope: `docs/EPISODE_01_ART_APPROVAL.md`. Blink, clean apartment, pawn-v2 and movement frames remain unapproved. Masters were not overwritten.

The opening demo plate retains **historical** approval in commits `8b6d61e` and `0b9b899`. Older historical phone/food JPEGs remain as provenance only. Character sheet/NPC approvals remain unestablished beyond documented scope.

## Active review plate (v2 cinematic)

| Path | Source | License | Notes |
|---|---|---|---|
| `scenes/a01-room-rent-worry.jpg` | AI-assisted; protagonist matched to user portrait | Original project asset | A01 open plate (solo player) |
| `scenes/a01-evening-phone.jpg` | AI-assisted cinematic plate | Original project asset | A01 phone outcome — staging |
| `scenes/a01-evening-food.jpg` | AI-assisted cinematic plate | Original project asset | A01 food outcome — staging |
| `scenes/a01-evening-pawn.jpg` | AI-assisted cinematic plate | Original project asset | A01 pawn outcome — staging |
| `scenes/a01-landlord-ping.jpg` | AI-assisted cinematic plate | Original project asset | A01 landlord beat — staging |

Staging = not founder-approved until explicitly signed off.
| `characters/player-portrait.jpg` | User-supplied AI portrait | User asset for The Journey | Locked main character |
| `characters/player-sheet.jpg` | AI-assisted from user portrait | Original project asset | Expression sheet A01+A02 |
| `characters/npc-pawn-broker.jpg` | AI-assisted, style-matched | Original project asset | A01 NPC |
| `characters/npc-strip-supervisor.jpg` | AI-assisted, style-matched | Original project asset | A02 NPC |
| `characters/npc-collector-cousin.jpg` | AI-assisted, style-matched | Original project asset | A02 NPC |

Geometric SVG in `SceneStage.tsx` is **legacy / rejected** as final presentation.

Do not vendor PeepStudio, TaleWeaver, Continuity, or third-party packs without a license row here.
