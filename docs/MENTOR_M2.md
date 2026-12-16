# Mentor M2 — secure online AI Mentor

29 November 2026. Branch `feat/mentor-m2-secure-online`. Reuses M1 `MentorPanel`, offline tutor, `TeachingProvider` and `POST /api/mentor/inference`. Does not create a second Mentor system. No merge or deploy from this document.

## Audit summary

| Area | Finding |
| --- | --- |
| M1 UI | Lab / Academy / Life already share `MentorPanel` with Offline / Live / Unavailable labels |
| Inference route | Fail-closed by default; injectable handler in `browser.server.ts` |
| APInex | `apinexTeachingProvider` posts to `https://api.apinex.bond/v1/chat/completions` with fixed model + JSON schema |
| Cloudflare | `wrangler.jsonc` has no Mentor auth/quota bindings; Worker secrets must be read via OpenNext `getCloudflareContext` |
| Local pilot | Development-only path in `runtime.server.ts` when `MENTOR_LIVE_ENABLED` + free-model gates are set; ignored in production |
| Allowance | Founder reported ~9M tokens; **billing and reset terms are unverified** — treat as unconfirmed until the vendor invoice/dashboard is checked |

## What M2 adds

1. Optional `lessonId` Live requests: Academy-grounded answers are `evidence: academy_sourced` with real citations; otherwise `evidence: general_model` with **empty** citations (never fabricated).
2. HMAC HttpOnly session authenticator (`session.server.ts`).
3. Durable quota contract with subject + **global** micro-USD ceilings (`quota.server.ts`). Production requires a Durable Object (or equivalent) binding; memory meters are tests/local only.
4. Output safety review (`safety.server.ts`) plus kill switch `MENTOR_KILL_SWITCH=true`.
5. Production composition in `runtime.server.ts` that stays **null** unless every gate is present.
6. Extension seams for consented memory, persistent reviewed knowledge, live web search and future multimodal research (`extensions.ts`) — none installed.
7. Mock tests by default; synthetic live test file is skip-gated on `MENTOR_SYNTHETIC_LIVE_APPROVED=true` and performs **no** network I/O.

Offline tutoring remains the default UI path and the fallback when Live returns Unavailable.

## Security checklist

- [x] API key never sent to the client; Live body is question + optional lessonId only
- [x] Exact Origin allowlist + reject `sec-fetch-site: cross-site`
- [x] Server-derived subject from signed cookie (not caller-supplied identity)
- [x] Rollout allowlist + lesson allowlist + optional general-mode flag
- [x] Request size/time bounds and strict Zod schemas
- [x] Quota reservation before provider dispatch; retain on failure/timeout
- [x] Global daily micro-USD ceiling in the quota contract
- [x] Output review rejects secrets, advice patterns, URLs and invented citations
- [x] Kill switch forces Unavailable
- [x] Production fails closed without Durable Object quota binding
- [x] Provider errors sanitized (no upstream leakage)
- [ ] Founder-verified APInex identity, retention, subprocessors and **token allowance reset/billing**
- [ ] Provisioned Durable Object (or approved transactional store) in Cloudflare
- [ ] Production session issuance UX / account linking
- [ ] Educator review of general-model teaching quality
- [ ] Explicit approval for any real-provider call
- [ ] Staging soak + cost monitoring before public `MENTOR_BROWSER_ENABLED=true`

## Activation guide (production)

Leave Live **off** until every step is complete.

1. Verify APInex dashboard: model id, remaining allowance, reset time, whether overage is paid. Do not assume “free” from the model name.
2. `wrangler secret put APINEX_API_KEY` (preferred name). Rotate away any legacy oddly named secret after cutover.
3. `wrangler secret put MENTOR_SESSION_SECRET` (≥32 random bytes).
4. Set Worker vars (non-secret):  
   `MENTOR_BROWSER_ENABLED=false`  
   `MENTOR_KILL_SWITCH=true` (until go-live)  
   `MENTOR_PUBLIC_ORIGIN=https://miguel-365.miguel365.workers.dev`  
   `APINEX_MODEL=…` (approved id only)  
   `APINEX_INPUT_PRICE_MICRO_USD_PER_M` / `APINEX_OUTPUT_PRICE_MICRO_USD_PER_M`  
   `MENTOR_GLOBAL_DAILY_MICRO_USD`  
   `MENTOR_SUBJECT_DAILY` / `MENTOR_SUBJECT_MINUTE`  
   `MENTOR_ROLLOUT_SUBJECTS`  
   `MENTOR_APPROVED_LESSONS`  
   `MENTOR_GENERAL_ENABLED=true` only if general answers are approved
5. Implement and bind `MENTOR_QUOTA` Durable Object that atomically applies the same `reserve` contract. Without it, composition returns Unavailable.
6. Issue `journey_mentor_session` cookies only from a trusted server path after your own login/rollout check.
7. Integration-test forged cookies, origin/CSRF, exhausted global budget, quota outage, hostile output.
8. With **written** founder approval, set `MENTOR_KILL_SWITCH=false`, then `MENTOR_BROWSER_ENABLED=true` on staging only. Run one synthetic question. Confirm billed usage. Keep production flag false until review passes.
9. Instant disable: `MENTOR_KILL_SWITCH=true` or `MENTOR_BROWSER_ENABLED=false` and redeploy/vars update.

## Local development pilot (optional)

Already present for `next dev` only:

```
MENTOR_LIVE_ENABLED=true
APINEX_FREE_CONFIRMED=true
APINEX_API_KEY=…
APINEX_MODEL=free/deepseek-v4.1-flash
MENTOR_APPROVED_LESSONS=day-01
MENTOR_BROWSER_ORIGIN=http://localhost:3000,http://127.0.0.1:3000
```

Production Workers ignore this path (`NODE_ENV=production`).

## Synthetic live test (no automatic calls)

```
# After explicit approval only:
$env:MENTOR_SYNTHETIC_LIVE_APPROVED='true'
# plus local pilot env above
npm test -- src/lib/mentor/synthetic-live.test.ts
```

The suite asserts approval flags only. Perform a single manual POST yourself if a real call is authorized; do not automate retries.

## UI evidence

Live answers show `MENTOR · LIVE · ACADEMY` or `MENTOR · LIVE · GENERAL`. General answers include an explicit non-citation footnote. Capture desktop/mobile screenshots on staging after activation; M1 layout screenshots in `docs/mentor-m1/` remain the baseline chrome.

## Out of scope

- Merging or deploying this branch
- Building the Durable Object implementation in Cloudflare
- Massive corpus ingestion / progressive product memory
- Unknown public video repositories
- Paid provider calls without founder approval
