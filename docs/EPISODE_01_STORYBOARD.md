# Episode 01 — The Last Hundred

25 November 2026. Visual storyboard: `/world/episode/review`. New artwork and dialogue adaptation are not founder-approved.

The fixed story role is `player_default`; no canonical personal name has been added. The opening apartment is the environment reference. There is no newly invented landlord portrait: the landlord is a message sender.

| Scene | Shot and interaction | Engine connection |
| --- | --- | --- |
| 1 — Apartment | Wide opening plate, warm lamp and cool city. Two player-paced lines. | `a01_open`; displayed cash comes from the save. No action yet. |
| 2 — Message | Same room. A notification outside the artwork. | Amount and due day read the saved obligation. No action. |
| 3 — Reaction | Closer framing of the same protagonist. Two short lines. | No action. Current gameplay is a still; reviewed acting frames are needed. |
| 4 — Choice | Three in-story options, no timer. Cost and summary come from the active engine event. | `a01_keep_phone`, `a01_food_first`, `a01_pawn_radio`. |
| 5a — Phone | Lit phone and bare kitchen. Work can reach the character. | $85 cash; phone flag true; courier access later. |
| 5b — Food | Staples, dark phone. Contact comes through a neighbour. | $78 cash; stocked kitchen; energy gain; courier gated. |
| 5c — Pawn | A possession gone; weary reaction. New reference edit available for review. | $135 cash; radio pawned, reputation and energy decrease. Approved pawn scene still missing. |

The consequence sequences continue through the engine's existing rent choice, a state-dependent rent reaction, and sleep/scout choice. These are continuations of scene 5, not new episodes. Early rent pays $75, deferral keeps cash, and the flyer draws $40 with $55 repayment recorded. Rest and scout retain distinct skills, energy and scheduled stories. Completion hands back to Life with A02 reachable.

Current timing follows the existing engine: each committed choice advances a world day. Dialogue never does. The interface shows world day rather than falsely claiming all actions happen during a single evening.

## Asset evidence

![Opening apartment](../public/journey-art/scenes/a01-room-rent-worry.jpg)

Opening is the canonical composition. Message and reaction reuse it. The playable storyboard on the review route includes the full branching layout and clearly labels approval gaps.

![Phone consequence](../public/journey-art/scenes/a01-evening-phone.jpg)

![Food consequence](../public/journey-art/scenes/a01-evening-food.jpg)

These two plates have recorded historical demo approval, but need reference-based continuity repair before a final-film claim.

![Phone continuity revision for review](../public/journey-art/staging/episode01/phone-v2.png)

![Food continuity revision for review](../public/journey-art/staging/episode01/food-v2.png)

![Pawn revision for review](../public/journey-art/staging/episode01/pawn-v3.png)

These three new candidates preserve the opening's room and long sleeves more closely. Pawn-v3 restores the dark phone inadvertently omitted in v2. All three are unapproved. Gameplay currently holds the approved opening on pawn with an explicit missing-art notice. It does not substitute geometric figures.

## Review gate

Review identity, sleeves, room placement, gaze, lighting, props and the transition into each branch. Review the blink sheet at actual playback speed, not just as a contact sheet. Record any approval with exact file/hash and scope in the art manifest and provenance record. No new approval was inferred from this implementation request.
