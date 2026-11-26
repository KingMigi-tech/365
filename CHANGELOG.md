# CHANGELOG

## 0.3.9-cinematic-demo — 2026-11-24 (branch `journey/world-slice-v1`)

### Added
- Polished A01 cinematic demo (`/world/demo`): open + phone + food plates with CSS 2.5D motion
- Catalogue `imageSrc` for A01 evening phone/food; Life uses plates when available

## 0.3.8-player-portrait — 2026-11-24 (branch `journey/world-slice-v1`)

### Changed
- Main character is the **user-supplied portrait**; expression sheet + A01 open plate regenerated to match
- Characters review shows player once (portrait + sheet), then NPCs

## 0.3.7-characters-a01-a02 — 2026-11-24 (branch `journey/world-slice-v1`)

### Added
- Character bible for **A01 + A02**: player expression sheet + pawn broker, strip supervisor, collector cousin
- Review page `/world/characters`
- Readable contrast fix on “Why did this happen?” panel

## 0.3.6-cinematic-a01-open — 2026-11-24 (branch `journey/world-slice-v1`)

### Added
- Approved cinematic plate for A01 open (`a01-room-rent-worry.jpg`) + `CinematicSceneFrame` HUD
- Art review page `/world/art-review`; direction locked in `docs/VISUAL_DIRECTION_V2.md`

### Changed
- Geometric SVG no longer treated as final art; used only as fallback when no plate exists

## 0.3.5-visual-a01-a02 — 2026-11-24 (branch `journey/world-slice-v1`)

### Added
- Journey Visual Engine: catalogue + `resolveScene` + SVG `SceneStage`
- Approved art for **A01** (room share) and **A02** (bus turnstile) — consequence layers from saved flags
- Docs: `docs/VISUAL_ENGINE.md`

### Status
**Deployed** — https://miguel-365.miguel365.workers.dev/world · Version `41ac14d9-3d2e-4814-8f6b-0673ffcd2036` (visuals: A01 + A02 only)

## 0.3.4-settings-world-backup — 2026-11-24 (branch `journey/world-slice-v1`)

### Changed
- Moved **Backup (world only)** export/import/reset from `/world` into **Settings**
- `/world` links to Settings for backup; quick Reset remains on Life

### Status
**Deployed** — https://miguel-365.miguel365.workers.dev/settings · Version `6c348dd6-a758-45d7-9428-73607ef88486`

## 0.3.3-narrative-batch1 — 2026-11-23 (branch `journey/world-slice-v1`)

### Added
- Narrative schema + runtime on Life Engine (`src/domain/life/narrative/`)
- Catalogue of **50** story IDs; **5 playable** intertwined stories (A01, A02, B01, C01, D01)
- Scenario **Connected Lives** ($100) — Chapter 1 entry on `/world`
- Docs: architecture, catalogue, consequence matrix, batch report
- Tests for catalogue quotas, graph reachability, distinct outcomes, determinism

### Status
**Deployed** — https://miguel-365.miguel365.workers.dev/world · Version `551375a9-7928-4d76-bc3a-8ecbb7cdbe8a` (5 playable Connected Lives stories live).

## 0.3.2-lab-live-tape — 2026-11-23 (branch `journey/world-slice-v1`)

### Changed
- Market Lab chart prints each revealed session’s seeded **intraday path** as a forming candle
- **Stream on** (default): when a bar finishes printing, auto-reveal the next session so the tape keeps moving
- When Stream is off (or at the last session): **loop** the current path so the chart never freezes
- Header mark price tracks the live tick; Live / Replay on the chart toolbar

### Status
**Deployed** — Wait/Reveal still available for deliberate practice; Stream is the continuous market mode.

## 0.3.1-journey-ui — 2026-11-23 (branch `journey/world-slice-v1`)

### Changed
- Public brand: **The Journey** (nav mark TJ, layout/manifest, home, Lab title, curriculum copy)
- Contrast pass: darker soft text on light, brighter soft text on dark; danger token AA-safe
- Home CTAs: Enter Life + Market Lab + Academy map wording
- Weekly collab guide: `docs/WEEKLY_COLLAB.md`

### Status
**Deployed** — https://miguel-365.miguel365.workers.dev · Version `28022e08-a7c4-41e7-9094-b99d1c31f1f8` (The Journey UI + contrast). Storage keys remain `miguel365.*` until a planned migration.

## 0.3.0-journey-world-slice — 2026-11-22 (branch `journey/world-slice-v1`)

### Added
- Life Engine domain (`src/domain/life`): scenarios, integer-cent ledger, idempotent world-day ticks
- `/world` My Life vertical slice: $10 Start + New Professional, story choices, explanations, ledger
- Versioned world backup envelope `miguel365.world.backup` (export/import UI)
- Storage key `miguel365.world.v1` (separate from Academy / Market Lab)
- Nav link **Life**; docs `docs/JOURNEY.md`, `docs/LIFE_ENGINE_DESIGN.md`

### Status
**Built on branch** — not claimed deployed until Cloudflare smoke is re-verified for this revision.

## 0.2.3-market-v11 — 2026-11-22

### Changed
- Market engine **1.1.0**: clearer regimes, fat-tail shocks, wick air-pockets, volume↔range coupling, 24-step paths, richer news
- Auto-upgrade saved Lab scenarios to 1.1.0 (same seed, skills kept)
- Chart MA9 overlay (toggle) for educational context

## 0.2.2-market-lab-pro — 2026-11-22

### Changed
- Chart-first Lab layout, sticky Wait/Reveal, mobile coach sheet
- Trade plan (bias, invalidation, risk %) with process scoring
- Session scrubber, 1S/1W aggregation from one path, structure labels on reveal
- News-vs-price confirm/ignore/reverse prompt

### Status
**Deployed** — https://miguel-365.miguel365.workers.dev/lab · Version `b6fee04e-c051-43ba-8d77-31b05a5f90f8`

## 0.2.1-market-lab-chart — 2026-11-22

### Changed
- `/lab` chart: TradingView-style dark candlestick workspace (OHLC strip, volume pane, right price scale, crosshair, Candles/Line toggle)
- Default visible history denser (30 sessions) while still hiding the future path

### Status
**Deployed** — https://miguel-365.miguel365.workers.dev/lab · Version `862a3e16-155e-483f-a19f-214ca4999289`

## 0.2.0-market-lab — 2026-11-22

### Added
- Miguel Market Lab engines: seeded regimes/news/OHLC path, next-session order fills, learning scores
- `/lab` Explorer UI: fictional MGL chart, Wait → reveal, coach panel, gated candle builder & orders
- Persistence key `miguel365.marketlab.v1`; Vitest + Playwright coverage for Explorer

### Status
**Deployed** — https://miguel-365.miguel365.workers.dev/lab · Version `4e691ba9-6a0c-42f7-aada-3afc8c1060a7` (browser-verified Wait → reveal → refresh persistence). Note: Worker env still labels footer `0.1.0-phase1` until env vars are bumped.

## 0.1.1-phase1 — 2026-11-22 (local; deploy status separate)

### Changed
- Typed curriculum schema via `defineLesson` (objectives, prerequisites, practiceMode, reflection, version)
- Days 1–7 mastery content; Day 3 interactive `price_match` (buyers/sellers — not timeframes)
- Lesson flow: teach → practice → quiz → **reflect** → unlock (streak on study completion, not trades)
- Practice Lab `/lab`: educational line chart; OHLC candle walkthrough gated after Day 6
- Today dashboard IA, Settings (`/settings`), nav (Today / Journey / Lab / Journal / Discovery / Settings)
- Skip link + `aria-current` mobile/desktop nav; guest persistence warnings

### Tests
- Unlock + reflection gate
- localStorage restore / export-import round-trip (jsdom)
- Day 3 curriculum assertions (no premature timeframes)

### Status
**Deployed** — https://miguel-365.miguel365.workers.dev · Version `27f7f8b6-fb86-4ac3-861c-68c09a773eab` (browser-verified home + `/lab`).

## 0.1.0-phase1 — 2026-11-22

### Added
- Next.js App Router Miguel 365 scaffold (TypeScript, Tailwind)
- OpenNext Cloudflare Workers deploy scripts (`npm run deploy`)
- Product constitution docs and Phase 1 PRD/vision/curriculum/discovery/backlog
- Curriculum registry for 365 days; full interactive Days 1–7
- Guest local progress, XP/streak basics, export/import, legacy v3 peek/import
- Dual journals (learning + product discovery)
- Supabase SQL migration stub + client helper (not live-verified)
- Vitest coverage for quiz scoring, unlock gates, curriculum registry, journal separation
- PWA manifest + icons
