# The Journey project continuity

The Journey is an independent, global financial-life simulation. Work, entrepreneurship, savings, banking, debt, investing, taxes, housing, relationships, family responsibilities and economic shocks should interact in one fictional world. Players should be able to experience setbacks and recover through decisions that change what happens next. Academy and Market Lab remain complementary experiences with separate clocks and saves.

## Where to start

| Question | Reference |
|---|---|
| What is the product direction? | [Blueprint pointer](../THE_JOURNEY_MASTER_PRODUCT_BLUEPRINT.md), [Journey overview](JOURNEY.md), [weekly collaboration guide](WEEKLY_COLLAB.md) |
| How do money, time and saving work? | [Life Engine](LIFE_ENGINE_DESIGN.md), [repository architecture](ARCHITECTURE.md) |
| How do stories and choices connect? | [Narrative architecture](NARRATIVE_ARCHITECTURE.md), [50-story catalogue](STORY_CATALOGUE_50.md), [batch report](NARRATIVE_BATCH1_REPORT.md), [consequence matrix](CONSEQUENCE_MATRIX_BATCH1.md) |
| How should the world look? | [Visual direction](VISUAL_DIRECTION_V2.md), [visual engine](VISUAL_ENGINE.md), [character and environment references](JOURNEY_VISUAL_CONTINUITY.md), [art provenance](../public/journey-art/LICENSE.md) |
| Where are the companion experiences planned? | [Academy roadmap](ROADMAP.md), [Market Lab](MARKET_LAB.md) |
| Where is the offline AI mentor foundation? | [Architecture and roadmap](AI_MENTOR_ARCHITECTURE.md), [Stage B usage and handoff](AI_MENTOR_FOUNDATION.md) |
| Where is the Stage C online-capability prototype? | [Architecture review, mocked integration and activation gates](AI_MENTOR_STAGE_C.md), [local teaching endpoint and free-category pilot](AI_MENTOR_LIVE_TEST.md) |
| Where is Mentor M1 product integration? | [M1 audit, activation gates and handoff](MENTOR_M1.md), [visual review](mentor-m1/REVIEW.md) |
| Where is video-learning research for Mentor? | [claude-video /watch spike: architecture and PoC plan](VIDEO_LEARNING_RESEARCH_SPIKE.md) |
| Where is Mentor M2 secure online design? | [M2 security checklist and activation guide](MENTOR_M2.md) |
| Where is the Mentor integration audit and capability checklist? | [Mentor integration audit](MENTOR_INTEGRATION_AUDIT.md) |

Use story definitions and the Life Engine to check current behavior. Keep historical reports as dated records. This page carries the founder's November 24, 2026 priorities forward. Where older notes propose expanding directly into another story batch, follow the quality gate below.

## Current implementation and next work

16 December Mentor M9 remediation: branch `fix/mentor-final-remediation` (PR #15) aligns roadmap status with the Codex progress table (M9.1/M9.2/M9.5 need fixes; M9.3/M9.4 provider pending; M9.7 pushed, not merged), ports citation + flag authority, memory isolation/correction protection, honest budget overage fail-close, and RAG recall past the 85% labeled gate. Independent mentor unit suite: 271 passed, 1 skipped. Multi-isolate budget still needs Durable Objects (M9.8/M9.9). Providers stay fail-closed. No merge or deploy without founder approval. See [roadmap](AI_MENTOR_ROADMAP.md), [remediation report](MENTOR_FINAL_REMEDIATION.md) and [release audit](MENTOR_FINAL_RELEASE_AUDIT.md). Gate-check automation draft: [MENTOR_GATE_AUTOMATION.md](MENTOR_GATE_AUTOMATION.md).

29 November video learning spike: evaluated MIT `/watch` skill (bradautomates/claude-video v0.3.2). Useful as a separate content-ops worker for Journey-owned videos; not for Cloudflare web app or open YouTube ingest. No install, download, API spend, Mentor UI change, merge or deploy. See [spike](VIDEO_LEARNING_RESEARCH_SPIKE.md).

28 November Mentor M1: reusable offline Mentor workspace in Market Lab, current published-lesson assistance in Academy, and read-only fictional Life context at `/world`. Branch `feat/mentor-m1-product`; no animation/gameplay edits. Separate browser inference boundary is tested with mocks and deliberately remains unavailable until authenticated, authorized, durably metered services and reviewed provider composition are provisioned. CLI pilot gates unchanged. See [M1 audit, activation gates and Cursor handoff](MENTOR_M1.md). Founder handles deployment separately; no release approval is inferred from this PR alone.

29 November Mentor M2: secure online Mentor design on `feat/mentor-m2-secure-online` — session auth, durable quota contract, kill switch, sourced vs general Live evidence, APInex via Worker secrets, offline fallback preserved. Production stays fail-closed without Durable Object quota + explicit flags. Founder ~9M-token allowance billing/reset **unverified**. No merge/deploy; no real-provider calls without approval. See [MENTOR_M2.md](MENTOR_M2.md).

29 November: Founder asked for live API online ahead of a large knowledge feed. Local `next dev` browser pilot remains available via `.env.local` (`MENTOR_LIVE_ENABLED` + `APINEX_FREE_CONFIRMED`) using `free/deepseek-v4.1-flash`. Production/Workers stay fail-closed. Hard request/body/source caps remain; massive corpus ingestion is still a separate knowledge-pipeline task.

28 November character animation Task 8: production spec, blink frame extracts, track registry (only blink/environment/fallback active), frame inspector. Breathing/gaze/head missing — not faked. Merged via PR #8. See [spec](EPISODE_CHARACTER_ANIMATION_SPEC.md).

26 November Episode 01 art promotion: founder approved staging masters phone-v2, food-v2 and pawn-v3 for A01 consequence scenes only. Optimized runtime derivatives and engine-backed wiring live on `journey/ep01-art-promotion`. Blink/clean/pawn-v2 and motion studies remain unapproved. See [approval record](EPISODE_01_ART_APPROVAL.md). No merge or deploy until review.

26 November AI mentor Stage C follow-on: `feat/mentor-stage-c` adds mocked APInex adapter, knowledge-revision planner, web-evidence contract, and a local-only `POST /api/mentor/teach` generative teaching pilot (production `NODE_ENV` always disabled). Re-verified: 154 unit tests, typecheck, lint, build. Live free-category calls stay on loopback per [live test guide](AI_MENTOR_LIVE_TEST.md). No merge/deploy of Stage C until founder authorizes. Content remain authored-not-reviewed; `MENTOR_APPROVED_LESSONS` is an operator allowlist only.

26 November AI mentor Stage B: offline extractive tutor library merged via PR #4 under `src/lib/mentor` with architecture and usage docs. Parallel visual work below remains independent.

26 November visual-default update: the founder requested "i dont want the text be the default but the story picture we did". `/world` now directly renders the cinematic EpisodePlayer in the full-screen shell. Existing legacy saves see a clearly labelled featured Last Hundred cover without any automatic save changes. The former dashboard and scenario manager are at `/world/records`, reached by Records & saved lives. Refresh stays on the visual route. Other scenarios retain their original gameplay under records; the cover does not claim their missing art has been produced. See [proof](EPISODE_PROOF.md).

26 November update: Episode 01 and the normal-browser saved-lives switcher are deployed with founder authorization. See [deployment evidence](EPISODE_PROOF.md). `/world` now lets an existing player open Connected Lives, New Professional or The $10 Start while preserving each scenario's progress. Episode 01 also offers this entry for legacy saves; private browsing is no longer needed. Single-life backups remain compatible and export the active life only. Other scenarios still use their existing presentation and have not acquired cinematic art through this change.

November 25 episode work: see [Episode 01 proof](EPISODE_PROOF.md) for the local full A01 player, state/persistence tests, art and motion review, and unresolved limitations. `/world/episode` now includes rent and closing choices; `/world/episode/review` contains unapproved reference edits and a real eyelid-frame proof. New art is not founder-approved and no deployment was performed. Preserve the exact dialogue cursor in world backups. The pre-existing pawn staging plate remains excluded from gameplay because its props conflict with the branch.

The local-first `/world` includes the legacy $10 Start and New Professional scenarios and the Connected Lives chapter. Connected Lives has five playable stories: A01 The Last Hundred, A02 The Bus Pass Dilemma, B01 The Warehouse Offer, C01 The Side Stall and D01 The First Virtual Share. The other 45 stories are catalogue entries. The world has a ledger, story flags, scheduled events and versioned backup and restore. The polished A01 cinematic demo has recorded founder approval. Gameplay renders the opening, phone and food plates from story state and uses a portrait fallback on bound beats without plates.

1. Resolve the reported GitHub CI typecheck failure in a clean checkout. The workflow runs typecheck before build and the package script runs `tsc --noEmit`. Capture the failing output, check whether generated Next.js route types are available at that step, and verify the fix in the workflow order.
2. Confirm the character and location references and record asset-specific approvals. Complete the A01 gameplay art coverage, starting with the pawn outcome and then the closing beats. Review the existing choices and obligations before altering their presentation.
3. Play every reachable A01 path. Check that phone credit, food and pawning change both the ledger and the room as intended. Verify rent and loan outcomes against the recorded obligations, including the loan's $40 draw and $55 repayment due in seven days. Refresh, restore from a backup and advance into follow-on stories. Confirm the same consequences, opportunities and visual state survive.
4. Review all five playable stories before opening another batch. Verify distinct outcomes, story reachability, correct obligations, repeat-action protection and unchanged Academy and Market Lab progress.

## How to carry work forward

Before implementing a substantial change, inspect the relevant source and explain its current behavior, the problem and the smallest testable change. Document decisions where future contributors will look for them. Preserve existing saves and explain why when revising an earlier decision. Run relevant automated checks and verify visual flows on desktop and mobile. Record which behavior was implemented and tested, which art received explicit founder approval, and which version was deployed if authorized.
