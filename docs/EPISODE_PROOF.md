# Episode 01 quality evidence

25 November 2026. Episode prototype with local verification. The founder subsequently requested: "push to repo and lemme see the changes". This authorizes a repository commit and push to the review branch `journey/episode-01-player`; it does not approve new artwork, a merge to main, or deployment. Repository publication completion is reported with the resulting commit link in the conversation.

## Play and review

### Visual Life default — 26 November 2026

Founder instruction: "i dont want the text be the default but the story picture we did". Life navigation and `/world` now open the cinematic player itself. New players see the opening artwork and Begin episode. Existing A01 players resume their scene. Legacy players see the same artwork as an explicitly featured Connected Lives story, with Play The Last Hundred and access to their preserved life. No save is switched merely by visiting or refreshing. Financial and legacy gameplay surfaces are available explicitly at `/world/records`; the episode's modal Records panel remains available. Save & exit returns to Today.

Local verification: production build and lint passed; 12 desktop/mobile checks passed covering new, New Professional, $10 Start and Connected Lives saves, refresh, record navigation, save switching, and legacy engine choices. Desktop and mobile screenshots inspected. This uses existing gameplay art and makes no new artwork approval claim.

Published commit `026dee2` to Cloudflare Worker version `370e39de-7cba-4538-8701-2e744f9bc715`. All eight visual-default checks passed against the live site on desktop and mobile (19.7 seconds), including refresh and unchanged legacy saves. Default URL: https://miguel-365.miguel365.workers.dev/world .

### Normal browser access — 26 November 2026

The founder requested "i want it working for everything not just incognito". Life now offers a Your lives switcher for Connected Lives, New Professional and The $10 Start. Entering Episode 01 with a legacy save offers Play The Last Hundred. Switching first preserves the departing save, then starts or resumes the selected scenario. Existing saves retain their original active storage key and backup format; inactive lives use scenario-specific slots. Export in Settings still exports the active life only: switch to each life to back it up. This is browser-local persistence, not cross-device sync or cinematic artwork for the other stories.

Validation: 102 unit tests, lint and production build passed. Desktop and mobile browser tests started with a New Professional save, played a phone consequence, restored the original life exactly, then resumed the episode exactly after refresh. Storage failure and corrupt-save cases are covered. Deployed commit `3e3e394` to Cloudflare Worker version `a05bb56d-35f4-4d83-abe0-4c63a5ad9378`. Both desktop and mobile tests also passed against the published site (12 seconds). No incognito workaround is required.

### Deployment — 26 November 2026

The founder authorized publication with "proceed" after discussing publishing the episode branch. Deployed commit `105d4777885448f3b34c419181c237bae189a34b` to the configured Cloudflare Worker `miguel-365`, version `10916b7f-56ec-4da2-867b-f23cde07c266`. Live player: https://miguel-365.miguel365.workers.dev/world/episode . No merge to main was performed. This deployment authorization does not approve new artwork.

`node scripts/verify-episode-deployment.mjs` passed against the live site at desktop (1440px) and mobile (390px) widths: HTTP 200, begin episode, phone choice, $85 remaining, consequence preserved after refresh, artwork loaded, zero browser page errors. Checks used fresh browser contexts. Existing New Professional saves still use the legacy Life interface; a private window allows trying Episode 01 without replacing them.

- `/world/episode`: complete A01 engine playthrough, including rent and sleep/scout decisions.
- `/world/episode/review`: visual storyboard, new pawn revision, independently layered blink/rain proof, manual frame inspection.
- [Audit](EPISODE_PLAYER_AUDIT.md), [art workflow](EPISODE_ART_WORKFLOW.md), [animation decision](EPISODE_ANIMATION_WORKFLOW.md), [asset list](EPISODE_ASSET_REQUIREMENTS.md).

The implementation fixes the unfinished prototype's legacy-save replacement, lost dialogue position, premature ending and blocked keyboard choices. It adds progressive dialogue, scene changes, full consequences, exact save/restore position, skippable dialogue, reduced motion and Records with balances, obligation, explanations, ledger, history and backup export.

## Verification record

Engine checks cover all 18 opening/rent/ending combinations, exact balances, $40 loan principal and $55 repayment seven days after draw, early/deferred rent dates, duplicate requests, A02 reachability and phone-dependent courier eligibility. Presentation tests cover old saves, stale cursors, unchanged money/time during dialogue, backup round-trip, separate Academy/Lab keys and storage-quota failures.

Screenshots are actual browser captures, not design mockups. The walkthrough is captured playback, not a pre-rendered in-game action clip.

| Check | Observed result |
| --- | --- |
| `npm.cmd run typecheck` | Passed |
| `npm.cmd test` | 98 tests passed in 18 files, including 18 complete A01 branch combinations |
| `npm.cmd run build` | Passed; 45 static pages generated. Non-fatal Wrangler log-write warning outside workspace. |
| `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3101` + `playwright test e2e/episode.spec.ts e2e/world.spec.ts` | 14 passed: Chromium desktop and Pixel 5 emulation, all three branches, refresh, export, native keyboard activation, modal focus, legacy save preservation, reduced motion, actual sprite frame changes and no-save review route |
| `node scripts/art/validate-assets.mjs` | Output/reference hashes, dimensions/alpha and runtime art allowlist verified |
| `node scripts/capture-episode.mjs` | Paced full phone playthrough and independent motion recording captured; no page errors |

The first browser attempt hit a stale development/HMR server on port 3000 and could not hydrate. Tests were rerun against a separately started production server on port 3101. Playwright now uses the configured base URL for its server command as well as its requests. Initial screenshots also exposed cropped-out mobile props and an image-loading race: mobile now shows the full 16:9 plate, the stage preloads the next image, and captures wait for loaded art/fonts.

## Captured artifacts

- [Open the evidence viewer](episode01-proof/index.html).
- [Episode walkthrough](episode01-proof/episode01-walkthrough.webm) — 31 seconds, 1440×900, opening through completion and Records.
- [Character/rain motion](episode01-proof/motion-proof.webm) — 13 seconds, 1280×900, distinct eyelid drawings and a reaction pose.
- [Desktop choices](episode01-proof/desktop-choice.png), [mobile choices](episode01-proof/mobile-choice.png), [account records](episode01-proof/desktop-records.png).
- [Full storyboard capture](episode01-proof/chromium-motion-review.png).
- [Eyes closed](episode01-proof/motion-eyes-closed.png), [reaction drawing](episode01-proof/motion-reaction.png).

Start locally with `npm.cmd run start -- --port 3101` after a build, then visit `http://localhost:3101/world/episode` or `/world/episode/review`. The capture script uses fresh browser contexts and never touches the founder's browser profile. Recordings are silent. Reduced-motion behavior, frame changes and image loads were checked automatically; no physical-device FPS claim is made.

## Unresolved limitations

- **Not final cinematic production quality.** New art has no founder approval. Gameplay therefore uses the historical demo plates and a disclosed held opening on pawn. Review assets are isolated from gameplay.
- Historical phone/food plates change sleeves and furniture. They still need continuity repair. Landlord and reaction reuse the opening; closing uses the selected branch plate.
- New reference-based phone-v2/food-v2/pawn-v3 candidates repair room/sleeve continuity and restore the pawn phone. They are ready for founder review, not yet approved for gameplay. Pawn-v2 is retained as an unsuccessful intermediate.
- The new blink has real drawn eyelids but needs registration and edge cleanup. A reaction pose is not a smooth head turn. Breathing, hand/body gestures, foreground occlusion and complex-action clips remain missing.
- The existing engine has one next-bill slot. A loan replaces the displayed rent bill; bills are not automatically collected at due date. This is exposed, not repaired through visual fiction.
- Each engine choice advances a day. Dialogue does not. A same-evening clock would require a separate engine decision.
- Saves are local, not cloud-synced. This work does not solve simultaneous editing in multiple browser tabs.
- No audio performance/voiceover or real-device performance benchmark is claimed. Mobile checks use browser emulation.

## Approval evidence

Historical opening/phone/food demo approval is recorded in repository commits `8b6d61e` and `0b9b899` and the visual direction document. No new artwork, expression sheet, dialogue adaptation, motion sample or deployment was approved in this session. The next approval should name exact asset hashes and whether each is accepted for gameplay, not merely for style exploration.
