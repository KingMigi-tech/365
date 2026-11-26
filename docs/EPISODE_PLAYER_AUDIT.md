# Episode 01 visual and interaction audit

25 November 2026. Local implementation; no deployment or new founder approval.

## Inspected baseline

The working tree already contained an unfinished `/world/episode`, two staging JPEGs, and draft episode documents. This work extends those files and preserves unrelated changes. The Next 16.4.6 installed client-component guides were read before editing.

| Surface | Actual behavior before this pass |
| --- | --- |
| `/world` / `WorldClient` | Financial header, goals, decision cards, explanations and ledger dominate. A JPEG sits above decisions for some Connected Lives nodes. |
| `/world/demo` | A locally selected opening/phone/food plate demonstration; does not commit Life Engine actions. |
| Catalogue and resolver | Bind A01/A02 narrative IDs to logical expressions/props and optional JPEGs. Those logical layers do not make independently animated image layers. |
| `CinematicSceneFrame` and shared CSS | Duplicate the same JPEG at different scales. A whole-image scale is called breathe; an oval opacity overlay is called blink. Neither is character animation. |
| `SceneStage` | Retired code-drawn geometric figures. Not used as final art or brought back. |
| Unfinished episode | Automatically replaced legacy saves, forgot dialogue position, showed unapproved plates, had no typewriter, stopped before rent/closing, and swallowed Enter even on choice buttons. |

New Professional has no artwork because `events.ts` supplies legacy day cards, not `narrative.activeStoryId/nodeId`. `resolveScene` returns null without those identifiers. The catalogue contains only A01/A02. There is no New Professional casting, location reference, scene binding or plate. This is missing authored coverage, not a failed image request. No art for other episodes was started.

## Motion truth

| Existing effect | What moves |
| --- | --- |
| Far/mid parallax | Copies of one flattened scene; not separated depth assets |
| Breathe | Full JPEG scale/translation; no anatomical motion |
| Blink shutter | Dark oval, not eyelids |
| Lamp/city | Gradient opacity; lighting ambience only |
| Rain | Scrolling gradient; ambient overlay |
| Expression metadata | A tag or a different full-scene still; no facial rig |

The historical demo remains available as a historical reference. The new episode does not import its fake blink/breathe CSS. The episode uses one painting per shot, fade-in transitions, deliberate crops, and separately moving rain particles. Crops are camera framing, not acting. The review route demonstrates drawn eyelid frames and an independently moving window effect; a reaction pose cut is not a smooth head turn.

## Art findings

Opening has long sleeves, fridge left and window right. Phone and food demo plates change sleeves and the apartment arrangement. Their historical demo approval is recorded in commits `8b6d61e` and `0b9b899`; that does not establish pixel-perfect continuity or approve new assets. The pre-existing pawn JPEG still depicts a radio and was marked staging. Its gameplay binding has been removed. The unapproved landlord JPEG is not used in gameplay.

Production gameplay currently uses only the historical opening/phone/food plate set. The pawn branch holds the opening and discloses its missing art. New generated art is visible only in `/world/episode/review`. A finished cinematic art pass is still required.

## Small, testable implementation

Keep the existing engine graph and all prices. Add an immersive A01 presentation with opening, message, reaction, choice and three consequences, followed by the existing rent and closing decisions. Detailed accounts live in a modal Records panel. New Connected Lives starts enter the episode; existing A01 saves have a prominent resume link in Life.

`episodeBeats` projects from saved flags and the active node. Choices come from `activeEvent.choices`, including engine eligibility. `chooseEpisode` calls `applyLifeAction`, with one deterministic request ID per A01 node. A stale or duplicated click cannot reward twice. No money is written in visual components.

Optional `LifeState.episodePlayback` holds a version, state anchor, beat ID and line index. Migration preserves it, backup includes it, and old saves work without it. An anchor mismatch discards only stale presentation position. Dialogue and skip never tick time. Skip stops at the next choice. All financial actions retain the engine's one-day-per-choice behavior.

There is no automatic world creation on route entry. A start button creates a world only when no saved data exists. A legacy or unparseable save cannot be overwritten by opening the episode. A failed localStorage write leaves the memory cache unchanged. Native button keyboard activation is preserved, and Records uses a focus-trapping native dialog.

## Known engine constraints

The existing engine has a single next-bill slot. The flyer loan records $40 principal and replaces that slot with a $55 repayment due seven days after the loan action; it does not retain rent as a second obligation. Passing a due date does not automatically collect a bill. These are pre-existing limitations, exposed honestly in Records and tests. This presentation pass does not invent a parallel obligations system or silently change existing saves.

See [proof](EPISODE_PROOF.md), [storyboard](EPISODE_01_STORYBOARD.md), [art workflow](EPISODE_ART_WORKFLOW.md), [animation](EPISODE_ANIMATION_WORKFLOW.md) and [asset requirements](EPISODE_ASSET_REQUIREMENTS.md).
