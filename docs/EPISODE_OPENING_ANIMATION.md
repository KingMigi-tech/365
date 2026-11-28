# Task 7: opening animation technical decision

26 November 2026. PR #6 verified merged at commit 839b2a6; branch starts from fetched main. Review only. No new founder art approval, paid generation, engine changes, merge or deployment authorized.

## Technique decision before implementation

| Approach | Painterly acting and prerequisites | Runtime / budget judgment |
| --- | --- | --- |
| Registered raster frames | Preserves exact brushwork; expressions and anatomical movement require drawn intermediate frames. Fixed nose, eye corners, sternum and shoulder anchors prevent swimming. | Selected for this shot: native canvas, no dependency; small decoded frame set and deterministic timeline. |
| Skeletal/mesh deformation | Can articulate separated torso, head and eyes but stretching a flat bust invents hidden anatomy and distorts fabric/face. Needs clean overlapping parts, mesh weights and corrective drawings. | Reusable for many episodes after an artist rigs the layers; unjustified setup for this incomplete sheet. |
| Rive | Supports raster meshes and bone-controlled vertices; appropriate for painted parts, not only vectors. Still needs the same separated source art and rig authoring. | Additional editor/runtime workflow; no benchmark or license purchase made. Evaluate a real rig later against the same shot. |
| Live2D | Strong facial/deformer tooling; needs layered source and trained rigging, not a flattened JPEG. | Proprietary Core and publication terms need review for the project's entity/use; no installation or purchase. |

Sources consulted: [Rive meshes](https://rive.app/docs/editor/manipulating-shapes/meshes), [Live2D publication license](https://www.live2d.com/en/sdk/license/). These establish capabilities/terms, not a performance comparison. Existing workflow target remains under 2 MB delivery per mobile shot; source PNG masters currently exceed a delivery-ready budget.

## Source inspection and honest scope

`player-blink-v1.png`: three eyelid drawings plus one substantially different head pose, with contour fringes and body registration drift. `apartment-clean-v1.png`: intact table, phone and window but no foreground alpha layer. Both remain unapproved. Locked phone-v2, food-v2, pawn-v3 are never edited or loaded by the new animation component.

Implement an isolated review viewport: use frame 0 as a fixed bust, composite only a small feathered eye region from the half/closed drawings at common anchors, hold the body/silhouette stationary, and clip the table from the same clean reference as a foreground occluder. This eliminates whole-body registration jumps; it is not an anatomical redraw. Runtime alpha cleanup may remove only weak contour pixels, not repaint the face. Manual frames must expose any residual eye seams. Do not play the fourth pose as a head turn.

Rain uses two polygons inside the actual glass panes, leaving the frame stationary. Message appears outside the painting with a phone-location cue; no extra canonical dialogue. End state exposes a review-only choice preview with no engine handler. No choice is made automatically.

## Required drawings, not yet available

1. Same-canvas clean matte of full seated torso, elbows and hands behind the table; separate foreground table/phone/mug/wallet alpha with their existing geometry.
2. Three anatomical breathing drawings: rest, subtle inhale, exhale; stable pelvis/table contact, small clavicle and shoulder changes, sleeve-fold corrections. No whole-character scale.
3. Five registered gaze frames from current rest gaze to the phone, including eyelids and pupils with stable eye corners. Existing alternate pose cannot supply these.
4. Five head-lowering in-betweens with skull rotation, neck compression and shoulder correction; nose/ear landmarks recorded per frame. Include a worried brow transition without changing identity.
5. Professionally cleaned eye patch and silhouette mattes, plus static fallback with the identical registered composition.

No available local asset supplies items 2–4. No paid API/service will be invoked. This delivery can honestly prove a stabilized blink and scene timing, but **cannot meet the full polished acting success criterion** until these drawings exist and are reviewed. The missing reaction is held still and labeled, never disguised by camera movement.

## Reusable architecture

Pure timeline sampling maps elapsed milliseconds to eyelid index, scene phase and decision readiness. A canvas renderer handles composition in a fixed 1672×941 space; display scales uniformly to the viewport. React owns play/pause, manual inspection, reduced motion, visibility and modal obstruction. Time advances only while actively playing. Future approved tracks can add registered anatomical frames without rewriting playback or connecting to the Life Engine. Gameplay integration must pass motion/obstruction state and wait for explicit founder approval.

## Verification and delivery — 27 November 2026

Implemented at `/world/episode/review`: nine-second deterministic sequence, two 180 ms blinks, stationary room/bust, feathered registered eye patches, weak-alpha contour cleanup, glass-pane rain, source-painted foreground table occlusion, separate landlord reminder cue, settled choice preview, play/pause/reset/skip, manual frames and timeline scrubbing. The component accepts `obstructed` for a host modal; this review route has no modal. Hidden tabs pause the clock; reduced motion prevents playback. The original static opening is used while assets load or when loading fails. No review choice dispatches a game action. No generated or modified raster files, no paid services, no locked-art changes.

Visual inspection of desktop/mobile captures confirms distinct open/closed eyelids without the earlier whole-body jumps. This does not establish professional cleanup: the alpha threshold and feathered eye compositing are a provisional matte treatment, not artist-approved edges. The character/table seating relationship still needs the proper seated-body and foreground drawings listed above. There is no phone-screen illumination or smooth gaze/head reaction; the reminder is a separate review cue. Missing breathing/reaction drawings remain the main blocker to the requested cinematic quality.

Validation: typecheck, lint, 156 unit tests, production build and 12 existing Episode 01 browser tests passed. Six new browser tests passed across Chromium desktop and Pixel 5 emulation: actual frame playback, pause, localStorage isolation, manual inspection, choice-preview timing, keyboard skip, reduced motion and hidden-tab suspension. The initial blink assertion missed its 80 ms closed-eye interval; the corrected test observes browser animation frames. The two recording cases were rerun successfully to capture the whole viewport composition. The first sandbox build failed on Wrangler's external registry; the approved build rerun passed. No physical-phone or sustained performance benchmark was performed.

Source PNG payload is 3,642,032 bytes combined, exceeding the 2 MB delivery target. Review uses existing masters and a fixed-size canvas; optimized delivery derivatives and device profiling are still required before gameplay promotion. No heavy runtime dependency was added.

Browser-recorded evidence (actual playback, not edited pose transitions):

- [Desktop motion](episode01-animation/desktop-motion.webm)
- [Mobile motion](episode01-animation/mobile-motion.webm)
- [Desktop open](episode01-animation/chromium-opening.png) / [closed](episode01-animation/chromium-closed.png)
- [Mobile open](episode01-animation/mobile-opening.png) / [closed](episode01-animation/mobile-closed.png)

Delivery status: partial review study, not the completed polished acting sequence. Founder must review these exact motions and commission/approve missing anatomical drawings before production integration. No deployment or merge.

## Task 8 follow-on (28 November 2026)

Character animation asset production extends this document without replacing the Task 7 compositor. See [character animation specification](EPISODE_CHARACTER_ANIMATION_SPEC.md) and `scripts/art/episode01-animation-manifest.json`. Track activation only enables blink + environment + fallback; breathing/gaze/head remain missing.
