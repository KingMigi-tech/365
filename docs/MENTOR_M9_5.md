# Mentor M9.5 — AI token budget and resource management

Branch `feat/mentor-m9-5-token-budget`. Follows `docs/AI_MENTOR_ROADMAP.md`. Stops before external research integration (M9.4). Not merged or deployed. Live teaching remains fail-closed.

## Provider quota verification (9M statement)

The operator-stated allocation is **9,000,000** weighted units. This is **not** treated as a confirmed APInex balance.

Public APInex rules checked from provider docs (December 2026):

| Rule | Evidence |
| --- | --- |
| Free model `free/deepseek-v4.1-flash` | Eligible for free-category allowance; catalog weight **3** |
| Allowance math | `ceil((input + output) × weight)` for free models |
| Daily free allowance (no subscription) | Documented as **25M**/day resetting 00:00 UTC for eligible accounts — not 9M |
| Subscriptions | Period allowance instead of daily free; RPM varies by plan |
| Free-tier RPM | **15** requests/minute per account (shared) |
| Confirmation endpoint | `GET https://api.apinex.bond/v1/subscription` (server-side, authenticated) |

M9.5 does **not** call that endpoint (no automatic real-provider calls without founder approval). Operators can mark confirmation with:

- `MENTOR_STATED_ALLOCATION_TOKENS`
- `MENTOR_PROVIDER_QUOTA_STATUS=unverified|operator_stated|provider_confirmed`
- `MENTOR_PROVIDER_QUOTA_NOTE`
- `MENTOR_RATE_LIMIT_RPM`, `MENTOR_SIMPLE_MODEL_ID`, `MENTOR_COMPLEX_MODEL_ID`

API keys are never returned by `/api/mentor/budget` or the dashboard. `budgetConfigFromEnv` does not read `APINEX_API_KEY`.

## Architecture

```mermaid
flowchart TD
  A[Live or embedding request] --> B[Atomic reserve]
  B -->|ok| C[Dispatch provider]
  B -->|exhausted / rate limit / reserve| D[Fail closed]
  C --> E[Commit max reserved vs actual]
  F[Cache hit] --> G[Record avoided tokens]
  H[Offline teaching] --> I[Zero provider tokens]
  B --> J[Dashboard snapshot]
  E --> J
  G --> J
```

### Tracked dimensions

- Input / output / embedding / research tokens
- Weighted allowance units (free-model weight)
- Per feature and per conversation
- Daily and cumulative totals
- Remaining under hard cap and emergency reserve
- Cache hits and avoided usage

### Controls

- Warnings at **70% / 85% / 95%** of stated allocation
- Hard cap at **95%**; **5%** emergency reserve blocked for normal traffic
- Atomic reservations (serialized promise chain); Durable Object seam later for multi-isolate
- Rate limit default **15 RPM**
- Context compression for conversation, knowledge excerpts and memory hints
- Smaller flash model for simple operations; research refused until M9.4
- Ambiguous failures keep the reserved charge (no silent release)
- Live runtime stays null; when M9.6 activates, wire `getServerTokenBudgetManager().asMentorQuota()`

## Application surfaces

| Surface | Role |
| --- | --- |
| `GET /api/mentor/budget` | Safe JSON snapshot (no secrets) |
| `/mentor/resources` | Mentor resource dashboard |
| Settings → Mentor AI resources | Link into the dashboard |

## Files

- `src/lib/mentor/budget/*`
- `src/app/api/mentor/budget/route.ts`
- `src/app/mentor/resources/page.tsx`
- `src/components/mentor/MentorResourceDashboard.tsx`
- Offline/Live paths use compression helpers; offline teaching records zero-spend metering

## Explicit non-goals

- Enabling Live teaching or spending real APInex quota
- External web/YouTube research
- Reading or displaying API keys
- Multi-isolate Durable Object production binding (interface-ready only)
- Auto-calling the APInex subscription endpoint

## Verification

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| Unit tests (`src/lib/mentor`) | 106 passed, 40 skipped (open M9.1 acceptance + deferred recall@5 gate) |
| `npm run build` | Pass (`/mentor/resources`, `/api/mentor/budget` present) |
| Mentor browser tests (`e2e/mentor-m1.spec.ts`) | 16 passed (desktop + mobile) |

Founder approval is required before merge or deploy. External research (M9.4) and Live activation (M9.6) are out of scope.
