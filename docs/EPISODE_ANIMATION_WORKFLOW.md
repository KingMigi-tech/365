# Episode animation production decision

25 November 2026. Recommendation: layered raster art with short, registered frame sequences; occasional pre-rendered clips. No new animation dependency is installed.

## Comparison

| Approach | Visual fit | Runtime / cost | Implementation work |
| --- | --- | --- | --- |
| Registered raster frames | Preserves painterly texture and hand-authored expressions | Small loops need little code; texture memory and artist time scale with frames | Lowest risk for this episode; fixed registration is essential |
| Rive | Raster meshes and bones can deform painted layers; not limited to vector cartoons | Web runtime and rigging pipeline to maintain; current pricing includes free shipping, with additional paid plans | Strong candidate for repeated interactive acting, but our flattened JPEGs are not rigs |
| Live2D Cubism | Well suited to deformation of illustrated parts; not inherently limited to anime style | Web SDK, model textures and proprietary Core; publication licensing depends on entity/use | Higher setup cost: separated PSD parts, deformers, parameters and skilled rigging |
| Pre-rendered WebM/MP4 | Can preserve complex full-body action and lighting | Bandwidth, decode and alternative formats; no runtime rig | Use sparingly for standing, leaving, handing over objects; poster/fallback and skip required |

Rive supports raster mesh deformation ([official meshes guide](https://rive.app/docs/editor/manipulating-shapes/meshes)); consult [current pricing](https://rive.app/pricing) for team needs. Live2D offers a [Web SDK](https://docs.live2d.com/en/cubism-sdk-manual/cubism-sdk-for-web/) and has separate [publication terms](https://www.live2d.com/en/sdk/license/). We have not purchased licenses, benchmarked either runtime here, or claimed one cannot achieve the desired style. The recommendation is an engineering judgment based on this small slice, not a comparative benchmark.

## Implemented proof

`/world/episode/review` combines a clean reference-edited apartment with `player-blink-v1.png`, a transparent 2×2 sheet. It changes the rendered cell: open → half-closed → closed → half-closed → open. The chest is not repeatedly enlarged. Manual frame buttons expose each drawing. A fourth frame changes gaze and expression; this is a pose cut, not an interpolated head turn. Rain particles descend independently within the window. System reduced motion disables both loops.

No new character art is used in saved gameplay until explicit approval. Existing gameplay uses stills with shot transitions and ambient rain. The motion proof is unapproved and has minor position drift and edge artifacts; a professional cleanup pass is still necessary.

## Next production pass for A01 only

1. Keep an immutable 16:9 composition with clean background, foreground/table occluder and character layers sharing the same canvas origin. Keep face identity and the long-sleeve wardrobe from the opening.
2. Clean and register the blink frames at eye/nose/shoulder anchors; target a 120–200 ms blink closure with several seconds between blinks. Do not loop on every line.
3. Draw separate chest/shoulder in-betweens for breathing. A whole cutout scale is not sufficient for anatomical motion.
4. Draw a short worried-to-attentive turn and two hand/shoulder gestures. Use expressions selected from scene state, not randomized faces. Keep the rest pose stable.
5. Export transparent WebP atlases or individual frames; keep lossless masters. Avoid loading all future episodes. Pause motion when hidden or in Records, honor reduced motion, and make every clip skippable without bypassing a decision.
6. Only after reviewing this proof, compare a small Rive/Live2D rig against the same shot if repeated acting needs justify it. No framework migration is authorized by this document.

Working budgets (targets, not measured claims): one mobile shot under 2 MB compressed, no sustained long tasks during dialogue, avoid excessive transparent atlas area, test desktop plus a physical midrange phone. Current review PNGs are masters, not the optimized delivery format. See proof for what was actually measured/captured.
