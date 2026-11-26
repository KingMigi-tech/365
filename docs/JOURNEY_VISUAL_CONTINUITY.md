# The Journey character and environment references

Use the [approved cinematic direction](VISUAL_DIRECTION_V2.md) and the [asset provenance record](../public/journey-art/LICENSE.md). Git records explicit approval of the opening plate and the A01 cinematic demo with phone and food outcomes. Separate approval of the expression sheet and NPC portraits remains open in the visual direction notes. Capture future approvals with the date, asset version or path, and scope.

## Character bible

Paths are relative to `public/journey-art/characters/`. The [character registry](../src/domain/life/visual/characters.ts) holds current identifiers and the [review route](../src/app/world/characters/page.tsx) presents their assets.

| Registry ID | Story role | Reference and continuity |
|---|---|---|
| `player_default` | Current A01/A02 story role | Founder-supplied `player-portrait.jpg` anchors identity. Preserve the rounded afro with taper fade, neat beard and mustache, and stud earring. The existing scenes use an olive crew-neck. `player-sheet.jpg` depicts worried, relieved, tired and determined expressions for review. |
| `npc_pawn_broker` | A01 pawn-window contact | `npc-pawn-broker.jpg` shows greying short hair, a worn brown jacket and a tired expression. |
| `npc_strip_supervisor` | A02 industrial strip work contact | `npc-strip-supervisor.jpg` shows short dark hair, a high-visibility vest and clipboard. |
| `npc_collector_cousin` | A02 debt-linked contact | `npc-collector-cousin.jpg` shows a lean figure with a watchful expression and a thin jacket. |

The current registry uses the portrait for the existing protagonist role. Limit its reuse to the founder-designated recurring identity. Confirm that character's canonical name, major details and any broader casting or avatar decisions with the founder.

## Environment bible

| Location ID | Reference | Continuity and gaps |
|---|---|---|
| `room_share_evening` | `scenes/a01-room-rent-worry.jpg` is the locked opening reference. Runtime derivatives `a01-evening-phone-v2.jpg`, `a01-evening-food-v2.jpg` and `a01-evening-pawn-v3.jpg` are founder-approved (26 Nov 2026) from staging masters phone-v2, food-v2 and pawn-v3. | Match the opening plate's layout and camera perspective, worn wallpaper, thrift furniture, warm desk lamp and cool window light. Phone credit lights the phone, food adds staples, and the pawn path removes the radio with a lowered-hand pose. See [approval record](EPISODE_01_ART_APPROVAL.md). |
| `bus_turnstile_morning` | A02 bindings in the [scene catalogue](../src/domain/life/visual/catalogue.ts). | The fare gate, bus and walking path reflect transit choices. Work props reflect the work taken. An illustrated location reference and consistent camera framing are still needed. |

Follow the saved story node and flags when selecting variants. Reuse the established room and composition when changing individual props, expressions or lighting. Keep cash, debt and choices in the interface outside the illustration.

## Producing and reviewing a scene

1. Define the story beat and emotional intent, choose the established references and storyboard the required decision variants.
2. Create or source licensed illustration. Review anatomy, expressions, wardrobe, layout, camera and lighting against the references. Report missing plates and approval gaps.
3. Record provenance and explicit approval, then register the reviewed plates in the scene catalogue. Let the resolver select art from persisted Life Engine state.
4. Test relevant choices, refresh and backup restore. Check the plate and caption alongside the ledger, obligations and later story eligibility. Review desktop and mobile framing and reduced-motion behavior.
