# Mentor M9.7 — Final integration

Branch `feat/mentor-m9-7-final-integration`. Integrates approved Mentor modules into The Journey surfaces without merge or deploy.

## Unified service

`createMentorService` / `getBrowserMentorService` is the single ask path for:

| Surface | Access pattern |
| --- | --- |
| Market Lab | Dedicated inline workspace (`LabMentor`) |
| Academy | Floating dialog (`AcademyMentor`) |
| Life | Floating cinematic toolbar (`LifeMentor`) |

Capabilities (flag-gated):

- Persistent opt-in learner memory (M9.1)
- Verified Academy / RAG retrieval (M9.2)
- Controlled web research (M9.3) — **fail-closed** unless public + server gates are on
- Authorized video research (M9.4) — **fail-closed**; no arbitrary YouTube
- Token budget dashboard (M9.5)
- Feedback + evaluation dashboards (M9.6)

## Environment awareness

Context adapters expose read-only facts:

- Academy: `learningDay`, lesson version, objectives; practice does not award XP
- Lab: scenario/seed, revealed session, last close; no orders/future candles
- Life: `worldDay`, cash/savings/debt projection, recorded bill; private names excluded

`learningDay` / `worldDay`, balances, lessons and simulation mechanics remain owned by their existing engines. Mentor never writes them.

## Safety

- Mentor cannot independently modify balances, execute trades or change simulation state
- Integration tests freeze Lab/Life JSON before/after asks
- Forbidden mutation names are asserted absent from the service API
- Live teaching checkbox stays lesson-scoped; inference remains fail-closed at the server runtime until separately activated

## Feature flags

| Flag / env | Default | Role |
| --- | --- | --- |
| `NEXT_PUBLIC_MENTOR_ENABLED` | true | Master UI gate |
| `NEXT_PUBLIC_MENTOR_MEMORY` | true | Opt-in memory UI + wiring |
| `NEXT_PUBLIC_MENTOR_KNOWLEDGE` | true | Knowledge retrieval assumed on |
| `NEXT_PUBLIC_MENTOR_WEB_RESEARCH` + `MENTOR_RESEARCH_ENABLED` | false | Controlled web research |
| `NEXT_PUBLIC_MENTOR_VIDEO_RESEARCH` + `MENTOR_VIDEO_RESEARCH_ENABLED` | false | Authorized video research |
| `NEXT_PUBLIC_MENTOR_LIVE` + `MENTOR_BROWSER_ENABLED` | false | Live teaching |
| `NEXT_PUBLIC_MENTOR_BUDGET_UI` | true | `/mentor/resources` |
| `NEXT_PUBLIC_MENTOR_EVAL_UI` | true | `/mentor/evaluation` |
| `NEXT_PUBLIC_MENTOR_FEEDBACK` | true | In-panel feedback → `/api/mentor/feedback` |

Public snapshot: `GET /api/mentor/flags` (no secrets).

## Configuration & deployment

1. Deploy Worker/OpenNext as today; Mentor routes are server-rendered on demand.
2. Do **not** set research/live public flags until providers, quotas and founder approval exist.
3. API keys (`APINEX_API_KEY`, search keys) remain server-only — never `NEXT_PUBLIC_`.
4. No new database is required for M9.7. Memory stays browser-local until account sync (M9.8).
5. Budget and eval stores are process-local; multi-isolate durability awaits Durable Objects.

## Database migrations

**None for M9.7.** Rollback does not require schema reverse migrations.

Future account-backed sync (M9.8) must introduce explicit migrations under founder approval.

## Rollback

1. Set `NEXT_PUBLIC_MENTOR_ENABLED=false` (or revert this branch) to hide Mentor UI asks.
2. Keep Academy / Lab / Life engines untouched — their saves are separate keys.
3. Revert feature flags for research/live if a partial enablement was attempted.
4. No data migration to undo; optional: clear `miguel365.mentor-memory*` keys in browsers after consent revoke.

## Accessibility & UX

- Existing focus trap, status/loading/error roles, 44px targets and responsive Lab/dialog layouts retained
- Dashboard links and feedback form are keyboard reachable
- Reduced-motion e2e still applies

## Verification

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| Unit (`src/lib/mentor`, integration) | Pass (independent-review suites remain skipped pending open gates) |
| `npm run build` | Pass |
| E2E `e2e/mentor-m9-7.spec.ts` (chromium) | Pass (4/4) |
| E2E `e2e/mentor-m1.spec.ts` (chromium) | Pass (8/8) |

Independent review should confirm: surfaces wired, flags fail-closed, no simulation mutation, docs complete, no merge/deploy performed.
