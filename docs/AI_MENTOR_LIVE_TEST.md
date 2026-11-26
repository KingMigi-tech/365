# Stage C teaching endpoint and controlled local test

26 November 2026. This follow-on supersedes the earlier Stage C statement that no endpoint exists. `POST /api/mentor/teach` now supports generated beginner explanations and a follow-up question, with bounded published Academy passages and server-generated citations. `lessonId` keeps follow-ups on a known topic; optional `previousQuestion` provides bounded conversational context. No transcript is persisted. The separate `TeachingProvider` contract permits replacing the generation adapter without changing its answer contract. APInex is the only wired generation provider; offline authored text is the fallback.

The existing seven published lessons remain authored, not independently reviewed. `MENTOR_APPROVED_LESSONS` is an operator-controlled pilot allowlist, not an invented expert review. The endpoint accepts no source text, credentials, model names, URLs, game saves or memory from its caller. Output citation validation proves that IDs exist, not that every generated claim is accurate. Educator review and semantic safety evaluation remain required before a public release.

## Configuration

Set these only in ignored `.env.local`, never `NEXT_PUBLIC_` variables. The existing key value was not inspected, printed or changed during this implementation. Next.js loads the environment file during its build; no inference is called by the build.

```dotenv
APINEX_API_KEY=<your existing secret>
APINEX_MODEL=free/deepseek-v4.1-flash
APINEX_FREE_CONFIRMED=true
MENTOR_LIVE_ENABLED=true
MENTOR_TEST_TOKEN=<a separate random token of at least 32 characters>
MENTOR_APPROVED_LESSONS=day-01
MENTOR_MAX_REQUESTS=1
```

`MENTOR_LIVE_ENABLED` defaults off. `APINEX_FREE_CONFIRMED` is an explicit operator acknowledgment after checking current model eligibility/allowance, not an automatic pricing check. The model must exactly match `free/deepseek-v4.1-flash`; paid IDs and other model names are rejected. There is no paid fallback, top-up or retry. The vendor documents this ID as daily-free eligible in its [free model guide](https://apinex.bond/guides/free-llm-api-keys-for-developers-complete-list), and the fixed route in its [chat API documentation](https://apinex.bond/developers/models/chat). Recheck your account's current eligibility and pricing before sending a test; documentation is not a guarantee of billing behavior. Do not run if zero-cost eligibility cannot be confirmed.

`MENTOR_MAX_REQUESTS` defaults to 1 and is limited to 1–5 attempts per handler instance. Attempts are reserved before networking; failures consume them. A minimum 30-second interval applies. Dev reloads/restarts reset the counters. These are local single-process test limits, **not distributed production quotas**. `NODE_ENV=production` always disables the endpoint. Do not set `NODE_ENV` manually; `next dev` supplies development mode. A deployment needs durable quotas, user authentication and privacy review before this restriction is revisited.

The pilot access token is distinct from the APInex key. Never put either in frontend code. Browser-origin calls are rejected; only a controlled CLI client is intended. Start the development server bound to loopback to keep it off the network.

## Mock test first

```powershell
npm.cmd test -- src/lib/mentor/teaching.test.ts
```

Tests inject fake environment values and mocked fetch. They do not read `.env.local`, contact APInex, or consume allowance. Tests cover successful generation, secret non-disclosure, production/disabled/paid-model gates, access control, request bounds, lesson allowlisting, quota, 429 errors, bad citations, secret-shaped output and timeout fallback.

## One optional live free-category test (not executed by the agent)

1. Confirm the model is still free and your account permits it, then set the variables above. Enable only the reviewed-for-pilot lesson you intend to send. Use synthetic questions, with no actual learner or financial data.
2. Start: `npm.cmd run dev -- --hostname 127.0.0.1`.
3. In a second PowerShell terminal, enter only the separate pilot token at the masked prompt, then send one request:

```powershell
$mentorToken = Read-Host 'MENTOR_TEST_TOKEN (not the APInex key)' -AsSecureString
$mentorPlain = [System.Net.NetworkCredential]::new('', $mentorToken).Password
try {
  $mentorResult = Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:3000/api/mentor/teach' -ContentType 'application/json' -Headers @{ Authorization = "Bearer $mentorPlain" } -Body '{"lessonId":"day-01","question":"Explain what a stock is in simple language."}'
  $mentorResult | ConvertTo-Json -Depth 8
} finally {
  Remove-Variable mentorPlain, mentorToken -ErrorAction SilentlyContinue
}
```

The APInex key travels only from the server to APInex over HTTPS; it never appears in this CLI request. Expect `mode: generated`, explanation, follow-up question, source citations and token usage. A failed call returns `offline_fallback` with authored material and unknown cost/usage, without revealing the upstream error. Do not retry automatically. Stop the server and set `MENTOR_LIVE_ENABLED=false` after the test.

For a later deliberately authorized follow-up test, use the same `lessonId` with a new `question`, optionally `previousQuestion`; increase the pilot attempt limit explicitly (maximum five) and observe the 30-second interval.

## Safeguards and limitations

Request body 4 KiB; question 800 characters; previous question 800 characters; source payload 12,000 characters; response body 20,000 bytes; output maximum 600 tokens; overall provider deadline 15 seconds and body-read deadline 5 seconds. Fixed HTTPS host, no redirects, no tools, no external model cascade, no response cache. Missing usage remains null. Successful free-category responses report an estimated zero cost based on operator confirmation, not a provider billing receipt. No raw prompts, secrets or provider error bodies are logged by the implementation. Process memory holds the attempt counter only.

Prompt boundaries, limited scope checks and output schemas reduce risk but do not prove factual accuracy or comprehensive moderation. No personal investment picks or profit promises are permitted by the teaching policy. Sources and user text are treated as data, with no game-write capabilities. Minors' privacy, real user consent, robust output moderation and distributed quotas remain launch gates. The current test must use synthetic educational questions only.

No production secrets, existing saves, Academy progress, Life Engine mechanics or homepage files changed. No live inference, paid call, merge or deployment was performed.

Verification: all 154 tests across 23 files pass, including 11 new endpoint tests; typecheck, lint and production build pass. The build registers `/api/mentor/teach` and emits the existing sandbox EPERM warning for Wrangler's external log directory. This does not prevent compilation.

## Partner execution (26 November 2026 evening)

Committed on `feat/mentor-stage-c` (`1c86736`) and pushed for review. Mock teaching suite: 11/11. Full gate: 154/154 + typecheck + lint + build.

Live free-category attempt on `127.0.0.1:3000` returned **503 `Free-model configuration incomplete`** because `.env.local` still contains the placeholder `APINEX_API_KEY=your_key_here`, which the handler rejects by design. No provider call was made. After the attempt, `MENTOR_LIVE_ENABLED=false` and `APINEX_FREE_CONFIRMED=false` were restored. Replace the placeholder with a real APInex key (do not paste it into chat), set the pilot flags again, restart `next dev --hostname 127.0.0.1`, and re-run the single CLI request above.

No merge to `main` and no Cloudflare deployment of Stage C were performed.
