# A01 asset requirements and review status

25 November 2026. New art remains unapproved. `scripts/art/episode01-manifest.json` records file hashes and reference provenance.

| Asset | Current status | Required next step |
| --- | --- | --- |
| `characters/player-portrait.jpg` | Founder-supplied identity reference | Keep for this designated recurring character only |
| `characters/player-sheet.jpg` | Existing expression reference; separate approval not established | Founder review before using individual expressions |
| `scenes/a01-room-rent-worry.jpg` | Locked opening / historical approval | Keep composition as environment master |
| `scenes/a01-evening-phone.jpg` | Historical demo approval | Repair sleeves and room continuity against opening |
| `scenes/a01-evening-food.jpg` | Historical demo approval | Repair sleeves and room continuity against opening |
| `scenes/a01-evening-pawn.jpg` | Pre-existing staging, inconsistent props (radio visible) | Excluded from gameplay; retained as source history |
| `scenes/a01-landlord-ping.jpg` | Pre-existing staging | Not used; message uses UI over approved opening |
| `staging/episode01/player-blink-v1.png` | Newly generated reference edit, transparent four-frame sheet | Cleanup registration/edges; approve blink and reaction scope |
| `staging/episode01/apartment-clean-v1.png` | Newly generated background reference edit | Review layout/inpainting; not approved |
| `staging/episode01/pawn-v2.png` | Newly generated reference edit | Improved room/sleeves, but source phone disappeared; restore it before approval |
| `staging/episode01/pawn-v3.png` | Corrected reference edit; dark phone restored | Current pawn review candidate; explicit approval outstanding |
| `staging/episode01/phone-v2.png` | Reference edit preserving opening apartment and sleeves | Current phone review candidate; explicit approval outstanding |
| `staging/episode01/food-v2.png` | Reference edit adding groceries to original table | Current food review candidate; explicit approval outstanding |
| Foreground table/props occlusion layer | Missing | Export to shared scene coordinates |
| Anatomical breathing sequence | Missing | Draw chest/shoulder changes; not full-image scaling |
| Smooth head turn, hand gestures | Missing | Registered in-betweens; reaction still does not satisfy this |
| Rent reactions and sleep/scout closing plates | Missing | Retain branch props, change only acting/light |
| Complex-action clips | Deferred within A01 | Only if needed after motion review; no generated clips claimed |

Runtime never calls an image service. Unapproved assets are shown only in the review route, with labels. Missing pawn gameplay art uses a disclosed held apartment reference. No geometric substitutes are introduced. No NPC likeness or canonical name was invented.

Asset acceptance requires anatomy, facial identity, wardrobe, camera, furniture, light direction and branch prop checks; desktop/mobile framing; no painted financial HUD; provenance/license; exact-version founder sign-off. Background and character origins must agree before compositing. Current historical plates are not a finished continuity pass even though their demo approval is recorded.
