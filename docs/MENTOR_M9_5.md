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
- Smaller flash model for simple operations; research spend gated by `researchEnabled` (M9.3)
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

## Independent token budget audit — 8 December 2026

Reviewed `fecc270` with [nine mocked stress and regression tests](../src/lib/mentor/budget/independent-review.test.ts); [results](m9-5-review-test-results.json): **3 passed, 6 failed**. Live teaching remains disabled, so these are activation risks rather than observed production charges.

| Severity | Confirmed defect | Source |
| --- | --- | --- |
| High | The browser handler reserves but never commits or reconciles provider usage. A mock response reporting 120 input and 20 output tokens left the manager at zero actual usage with its reservation outstanding. Failures and timeouts likewise remain open. | `src/lib/mentor/browser.server.ts:79`, `:86`; `src/lib/mentor/budget/manager.ts:353` |
| High | Two independent manager instances each admitted an 8,100-unit request against the same configured 9,500-unit cap. The promise chain is atomic only within one process; Worker isolates and restarts have separate ledgers. | `src/lib/mentor/budget/manager.ts:68`, `:89`; `src/lib/mentor/budget/runtime.server.ts:36` |
| High | `commit` accepts negative token values and actual usage above the reserved amount. An above-reservation mock response pushed cumulative usage beyond the hard cap after dispatch. | `src/lib/mentor/budget/manager.ts:127`, `:213` |
| Medium | `recordCacheHit` accepts arbitrary avoided-token numbers without a cache key or proof of response reuse; no Mentor response cache is wired. Dashboard savings can be inflated. | `src/lib/mentor/budget/manager.ts:260` |
| Medium | Work reserved before UTC midnight and committed after it is charged to the new day. New-day reservations can already be open, allowing the daily cap to be exceeded. | `src/lib/mentor/budget/manager.ts:217`, `:226` |
| Medium | Missing usage is ambiguous. A manual zero-usage commit charges the reserved weighted floor but reports zero actual tokens. The browser path currently makes no such commit. | `src/lib/mentor/budget/manager.ts:218`; `src/lib/mentor/browser.server.ts:86` |
| Medium | The local CLI pilot uses its separate attempt count and never reserves in M9.5. It is disabled in production, but pilot requests bypass the central ledger. | `src/lib/mentor/teaching.server.ts:69`, `:123` |

Positive evidence: a 1,000-request mock burst admitted only eight 1,100-unit reservations under one 9,500-unit hard cap. Duplicate request IDs were refused while open and after commit; explicit pre-dispatch release permitted retry. A simulated partial/cancelled call retained its full reserved charge and could not then be released. The provider adapter parses reported token counts when present and returns `null` when absent, but those values are not connected to the browser ledger. The API requests nonstreaming output, so the cancellation probe is a simulated ambiguous bill, not an observed streamed provider response. No paid provider call occurred.

Under the **unverified** default 9M weighted-unit allocation, 5% reserve and weight 3, usable capacity is 8.55M units. Each browser request reserves `(16,000 + 600) × 3 = 49,800` units, permitting **171 full-size requests per manager instance** before the cap. The default 15 RPM would allow 900 requests/hour by rate alone; the allocation binds first. Separate instances invalidate this as a global spending guarantee. Provider balance, pricing, other account traffic and reset rules were not verified.

Prior offline Mentor and current offline Mentor both consume **zero provider tokens**. Compression reduces possible future prompt size, but Live is off and there is no measured before/after provider usage or billed-token baseline. The browser route still reserves the same worst-case 16,600 tokens per request, so compression does not raise its conservative request capacity. Cache savings are unverified.

**Not ready for approval as a production spending control across Worker isolates.** Remediations on `fix/mentor-final-remediation` close in-process defects: browser usage reconcile, cache-hit receipts, negative usage rejection, and hard-cap clamping on above-reservation commits. **Shared multi-isolate hard cap still requires a Durable Object (M9.8/M9.9).** Do not merge or deploy as a global spending guarantee until that coordinator exists.
