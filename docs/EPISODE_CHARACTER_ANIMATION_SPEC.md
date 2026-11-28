# Episode 01 character animation — production specification

28 November 2026. Task 8. Branch `journey/ep01-character-animation-assets`. Extends Task 7; does not replace its timeline architecture. Review-only. No Life Engine, homepage, or AI Mentor changes. Locked phone-v2 / food-v2 / pawn-v3 masters are never edited.

## Technique (unchanged)

Registered raster frames on a fixed canvas. No CSS scale-as-breathing, no pose-cut disguised as head turn, no mesh stretch of a flat bust for anatomy.

## Master canvas and registration

| Field | Value |
|---|---|
| Canvas | **1672 × 941** (matches `apartment-clean-v1` and Task 7 compositor) |
| Aspect | 16:9 |
| Origin | Top-left of the apartment plate |
| Character placement (current provisional) | Translate `(610, 220)`, uniform scale so body width ≈ `780` px |
| Eye patch (blink track) | Size `150 × 58` at body-local `(190, 182)` |
| Window rain polygons | Unchanged from Task 7 glass panes |

### Anchor landmarks (must be identical across all character frames)

Record nose tip, left/right eye outer corners, sternum notch, left/right shoulder tips, and table-contact points for every frame. Drift &gt; 2 px at 1672 width fails registration QA.

## Asset inventory (honest status)

| ID | Required content | Status | Source |
|---|---|---|---|
| `room.clean` | Clean apartment, no character | **Available · review-only** | `apartment-clean-v1.png` |
| `blink.open/half/closed` | Three eyelid drawings, same body registration | **Available · review-only** | Extracted from `player-blink-v1.png` into `staging/.../animation/blink-*-v1.png` |
| `character.seated.matte` | Full seated torso/arms/hands behind table, transparent BG | **Missing** | Gen attempt rejected: JPEG without true alpha; identity/pose not registered to master canvas |
| `foreground.table` | Table + lamp + phone + mug + wallet alpha | **Provisional attempt · review-only · inactive in playback** | Chroma-keyed from gen attempt → `foreground-table-v1.png` (provisional placement; not artist-approved) |
| `breath.rest/inhale/exhale` | Three anatomical breathing drawings | **Missing** | No reliable registered drawings produced |
| `gaze.01`–`gaze.05` | Rest → phone gaze with stable eye corners | **Missing** | Existing sheet pose-cut is not a gaze in-between |
| `head.01`–`head.05` | Head-lowering in-betweens + worried brow | **Missing** | Fourth blink-sheet cell must not be used as a turn |
| `expression.worried` | Worried brow transition on registered head | **Missing** | Tied to head/gaze package |
| `fallback.static` | Opening still identical composition | **Available · historical** | `a01-room-rent-worry.jpg` |

## Identity and continuity constraints

Preserve: rounded afro + taper fade, neat beard/mustache, stud earring, olive long-sleeve crewneck, blue jeans, worn apartment layout, warm lamp left / cool window right. Do not invent a new protagonist or wardrobe.

## Production pipeline (artist / tooling)

1. Lock camera using `apartment-clean-v1` as background plate.
2. Paint/export character and table layers as PNG with real alpha on the 1672×941 canvas (or registered body cells with documented placement).
3. Draw breathing / gaze / head packages with shared anchors; export lossless PNG masters into `public/journey-art/staging/episode01/animation/`.
4. Record each file in `scripts/art/episode01-animation-manifest.json` with SHA-256, dimensions, anchors, and `founderApproval: null`.
5. Activate a track in `animationTracks` only when every frame for that track has `status: available` and a verified hash.
6. Founder approval is asset-specific and must cite path + hash + scope before gameplay use.

## Generation capability result (this session)

Cursor image generation was available and used for two reference attempts. Outcomes:

- Seated cutout attempt → JPEG, no alpha channel → **rejected for track activation**
- Foreground table attempt → green-screen JPEG keyed to PNG → **provisional review artifact only**; lighting/prop continuity and placement need artist correction before activation

No paid API was used. Missing anatomical packages are marked missing rather than faked.

## Track activation policy

| Track | Active in review playback? |
|---|---|
| Environment (room + rain) | Yes (existing unapproved room) |
| Blink | Yes (extracted real eyelid drawings) |
| Foreground table | No (provisional file exists; not activated until registration QA + approval) |
| Breathing / gaze / head / expression | No (missing drawings) |
| Static fallback | Yes when assets fail or reduced motion |

## Success criterion for later Task

Believable acting requires the missing seated matte, foreground table (approved), breathing ×3, gaze ×5, head ×5, and worried expression package — all registered and founder-approved. Until then, delivery remains a stabilized blink + inventory + track architecture.
