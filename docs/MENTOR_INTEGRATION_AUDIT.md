# Mentor integration audit

Audit date: 8 December 2026. Repository: `KingMigi-tech/365`. Audited against `origin/main` at `8f3d61b` (merge of PR #11), PR #10 head `f87552d`, and the isolated reconcile branch `fix/mentor-m2-reconcile-main`.

Nothing here has been merged or deployed. No real provider request was made: every inference test replaces `fetch` with a mock, and no credential was read, printed or used.

## Classification key

| Label | Meaning |
| --- | --- |
| **Operational and tested** | Runs in the shipped product path and has passing automated tests that exercise it |
| **Implemented but disabled** | Code and mocked tests exist; a gate (flag, missing binding, missing secret) keeps it off |
| **Partially implemented** | Some required parts exist; at least one part needed for real use is missing |
| **Interface or documentation only** | Types, contracts or prose only; no behaviour behind them |
| **Not implemented** | Nothing in the repository |

A source file existing does not move a capability up this list. "Tested" means the test exercises the behaviour, and mocked tests are called mocked.

## Update: main moved during the audit

While this audit was in progress, `main` advanced from `8f3d61b` to `96d7484` (PRs #13 and #14 merged the M9.0 to M9.6 chain: baseline, memory, RAG, token budget, web research, video research design, evaluation). The findings and checklist below were written against `8f3d61b`. After merging the new `main` into this branch (four source conflicts resolved, see section 2), the picture changes as follows:

- Persistent memory, RAG expansion, web research, video research, token budget and evaluation code is now on `main`. Treat each as **implemented but disabled / fixture-tested**, not operational: nothing calls a real search, video or inference provider, and the budget and evaluation stores are process-local.
- `main`'s `runtime.server.ts` still returns null (it now carries a comment to wire `getServerTokenBudgetManager().asMentorQuota()` later). This branch replaces it with the secure composition from PR #10.
- The M9.7 unified service, flags and feedback form are still **not** on `main`.
- Open design item: two quota designs now exist, the M9.5 token budget and the M2 micro-USD quota contract. This branch loosened `MentorQuota.reserve` so `estimatedMicroUsd` is optional, which keeps the M9.5 adapter valid, but a single durable ledger is still required (section 7, item 3).

## 1. Findings from the independent inspection, re-verified

| # | Finding | Verdict | Evidence |
| --- | --- | --- | --- |
| 1 | PR #9 is merged | **Confirmed** | `gh pr view 9`: MERGED 2026-11-28T13:12:29Z |
| 2 | PR #10 open and not mergeable | **Confirmed** | `gh pr view 10`: OPEN, `mergeable: CONFLICTING`, `mergeStateStatus: DIRTY`. `statusCheckRollup` is empty, so no CI ever ran on it. |
| 3 | PR #11 is documentation, not video integration | **Confirmed, and it is already merged** | PR #11 MERGED 2026-11-29T19:02:39Z; 2 files: `docs/VIDEO_LEARNING_RESEARCH_SPIKE.md`, `docs/JOURNEY_CONTINUITY.md`. No code. |
| 4 | `runtime.server.ts` returns null even when the flag is on | **Confirmed on `main`** | `git show origin/main:src/lib/mentor/runtime.server.ts`: `if (bindings.MENTOR_BROWSER_ENABLED !== "true") return null; return null;`. PR #10 replaces this with a real composition that is still off (see section 3). |
| 5 | Persistent learner memory is only an extension interface | **Confirmed on `main`** | `src/lib/mentor/extensions.ts` defines `ConsentedLearnerMemory`; no implementation exists on `main`. A browser-local implementation exists on the unmerged branch `feat/mentor-m9-1-memory` with no PR. |
| 6 | Retrieval is based on locally authored Academy lessons | **Confirmed** | `knowledge.ts` `ingestAcademy` reads the curriculum; `retrieval.ts` `LocalKnowledgeRetriever` is lexical over those entries. A larger corpus design is on unmerged `feat/mentor-m9-2-rag`. |
| 7 | Live web research is not wired to a provider | **Confirmed** | `web-evidence.ts` is a contract; `webSearchCapability(undefined)` returns `"unavailable"`; nothing implements `CurrentFactsSearch`. The M9.3 branch adds a pipeline tested with fixtures only. |
| 8 | Durable production quota is unfinished | **Confirmed, and worse than stated** | PR #10 defines a `MentorQuotaDurableObject` interface only. There is no Durable Object class, no `durable_objects` binding or migration in `wrangler.jsonc`, and no worker entry that could export one. See bug B1. |

## 2. PR #10 conflicts and reconciliation

- Base: `main` `8f3d61b`. PR merge-base: `869df8c` (before PR #11). PR #10 adds 20 files, +1096 / -97.
- **One textual conflict**: `docs/JOURNEY_CONTINUITY.md`, a single hunk. Main added the video-spike row; PR #10 added the M2 row. Both rows are kept. No source file conflicts.
- Reconcile branch: `fix/mentor-m2-reconcile-main`, created in the isolated worktree `.worktrees/m2-reconcile` from `origin/main`. PR #10's head was merged in (`f9ea645`), then the hardening below was added. PR #10's own branch was not modified.
- Task 8 and M1 preserved: the full Chromium Playwright suite (33 tests, including `episode`, `opening-animation`, `saved-lives`, `visual-life-default`, `mentor-m1`) passes on the reconcile branch.
- UI scope: PR #10 itself changes `MentorPanel.tsx` (about 20 lines: Live evidence label and optional `lessonId`) and one `e2e/mentor-m1.spec.ts` mock line. These came with the PR and are required for the `evidence` field. **No styles or assets were touched and no further UI change was made.**

### Downstream impact on the M9 branches (not resolved here)

The M9.0 to M9.7 branches were cut from `main` and do not contain M2. A dry merge (`git merge-tree`) of `feat/mentor-m9-7-final-integration` with the reconcile branch conflicts in four files: `MentorPanel.tsx`, `browser.server.ts`, `extensions.ts`, `runtime.server.ts`. These must be resolved when M2 lands, M2 first. The M9.5 budget module and M2's micro-USD quota overlap and need one design (section 6).

## 3. Verified capability checklist

| Capability | Classification | Evidence | What is missing |
| --- | --- | --- | --- |
| Offline Mentor in Lab, Academy and Life | **Operational and tested** | `mentor.test.ts` (34), `product.test.ts`, `e2e/mentor-m1.spec.ts` (8 pass). Reads context only; saves unchanged (asserted in e2e). | None for offline scope. |
| Authored Academy retrieval (RAG) | **Operational and tested** (scope: authored lessons only) | `retrieval.ts`, `knowledge.ts`, tests in `mentor.test.ts` | No external or expandable corpus on `main` |
| Browser inference route `/api/mentor/inference` | **Implemented but disabled** | `browser.server.ts` handler; `integration-audit.test.ts` drives it end to end with a mocked provider. On `main` the runtime always returns null. | Gates in section 4 |
| Secure runtime composition (PR #10) | **Partially implemented** | `runtime.server.ts` composes auth, authorization, quota, provider and output review only when every gate is present. Tested with mocks. | Durable Object, session issuance, verified provider terms |
| Kill switch | **Operational and tested** (mocked) | `MENTOR_KILL_SWITCH=true` forces 503; shipped default in `wrangler.jsonc` is `true` with `MENTOR_BROWSER_ENABLED=false` | Operator runbook drill on staging |
| Origin / CSRF checks | **Operational and tested** (mocked) | Exact-origin allowlist plus `sec-fetch-site` rejection; forged origin returns 403 before quota or provider | None |
| Session verification (HMAC cookie) | **Operational and tested** | `session.server.ts`; forged, missing and expired cookies return 401 before any spend | None |
| Session issuance (login or rollout cookie) | **Not implemented** | `signMentorSession` and `mentorSessionCookieHeader` are called only from tests. No route sets the cookie and the app has no accounts. | A trusted issuing path |
| Authorization (rollout subjects, lesson allowlist, general-mode flag) | **Implemented but disabled** | Tests show out-of-rollout subjects and unlisted lessons get 403 with no spend. Rollout list is an environment string. | A real subject source (accounts) |
| Output validation | **Partially implemented** | `safety.server.ts` plus Zod schemas: rejects URLs, key echo, advice and guarantee patterns, invented citation ids, oversize. Tested. | Regex only; no semantic or educator review, so fluent but wrong answers pass |
| Durable quota | **Interface or documentation only** | `MentorQuotaDurableObject` interface and a process-local `createMemoryQuota`. No class, binding or migration. Missing binding makes composition return null (tested). | Atomic Durable Object (or equivalent) store |
| Allowance and cost accounting | **Partially implemented** | Reservation is micro-USD only. APInex free models bill a weighted token allowance, not USD (section 5), so the free path reserves 0 micro-USD. | Token-weighted global ceiling in the durable store |
| APInex provider adapter | **Implemented but disabled** | `apinexTeachingProvider` (fixed URL `https://api.apinex.bond/v1/chat/completions`, `redirect: "error"`, bounded body, Zod envelope). Verified with mocked `fetch` only. `docs/AI_MENTOR_LIVE_TEST.md` records the one real attempt: it stopped at a placeholder key, so no real call has ever been confirmed. | One approved synthetic call to confirm the real response shape and usage fields |
| Local development pilot | **Implemented but disabled in production** | `localBrowserPilot` requires `NODE_ENV !== production`, `MENTOR_LIVE_ENABLED`, `APINEX_FREE_CONFIRMED`, the exact free model and a lesson allowlist; in-memory quota. `teaching.test.ts` (11). | Not a production path by design |
| Persistent learner memory | **Interface or documentation only on `main`** | `extensions.ts` types. Browser-local opt-in implementation exists on unmerged `feat/mentor-m9-1-memory` (no PR). | Merge decision; account-backed store does not exist |
| Verified knowledge retrieval beyond local lessons | **Interface or documentation only on `main`** | `updates.server.ts` plans revisions but persists nothing. RAG expansion is on unmerged `feat/mentor-m9-2-rag`. | Merge decision; reviewed ingestion |
| Controlled live web research | **Interface or documentation only on `main`** | `web-evidence.ts` contract; capability reports `"unavailable"`. M9.3 branch: pipeline tested with fixtures, no provider, no network. | Provider selection, quota, approval |
| YouTube and multimodal research | **Interface or documentation only** | PR #11 is a merged research document. M9.4 branch is a design with fixtures; nothing is installed and no video is fetched. | Founder-approved architecture and assets |
| Token budget monitoring | **Not implemented on `main`** | M9.5 branch has a process-local ledger and dashboard (unmerged); it is not shared across Worker isolates | Durable ledger; merge with the M2 quota |
| Feedback and evaluation dashboards | **Not implemented on `main`** | M9.6 and M9.7 branches (unmerged) | Merge decision; persistence |
| Unified service, flags, three-surface access | **Not implemented on `main`** | M9.7 branch (unmerged) conflicts with the reconcile branch in four files | Reconcile after M2 lands |
| Mentor-specific telemetry and alerting | **Not implemented** | Only Workers `observability.enabled`. No per-request cost, refusal or quota metrics. | Needed before staging soak |
| Secret hygiene | **Operational and tested** | `.env.local` is git-ignored; `git grep` on `main` finds no `sk-apx` or bearer values; `.env.example` holds names only; key is read from Worker bindings via OpenNext and never reaches the client or responses (asserted in tests) | Remove the legacy secret name `apinex` after cutover |

## 4. Verification of the requested controls

| Control | Status | How verified |
| --- | --- | --- |
| Authentication | Verification works; issuance absent | Forged, missing and expired cookies return 401 with zero quota and zero provider calls |
| Authorization | Works against env lists | Out-of-rollout subject and unlisted lesson return 403 with zero spend |
| Environment configuration | Fails closed | Missing kill-switch clear, flag, short secret, empty rollout, empty model, missing or malformed Durable Object all return Unavailable with zero provider calls |
| Kill switches | Works | `MENTOR_KILL_SWITCH=true` overrides every other setting; default shipped value is `true` |
| Output validation | Works for the listed patterns | Unsafe advice, URL, key echo, invented citation, malformed or oversized provider payloads return 503 with a sanitized body |
| Quota order | Reserve before provider | Test records call order `reserve`, then `provider`; failed and unsafe attempts still consume quota; no automatic retry |
| Durable quota | **Not met** | See section 3 |
| Real spend | None | `fetch` is stubbed in every test; the only checked request is the mocked one to `https://api.apinex.bond/v1/chat/completions` |

## 5. APInex allocation and accounting rules (documentation only, no authenticated call)

Sources read (public pages, no key): `https://apinex.bond/developers/models/chat` and `https://apinex.bond/guides/free-llm-api-keys-for-developers-complete-list` (catalog checked by the vendor on 18 November 2026).

- Endpoint and shape match the adapter: `POST https://api.apinex.bond/v1/chat/completions`, OpenAI-compatible `choices[].message.content` with optional `usage`.
- A `free/` model uses a **separate weighted daily allowance and does not charge the paid wallet**. Consumption is `ceil((input_tokens + output_tokens) x weight)`. `free/deepseek-v4.1-flash` has weight 3 and is listed as daily-free eligible. Weight multiplies allowance use; it does not grant extra requests.
- Account state is exposed by a subscription endpoint with `tokens_remaining`, `resets_at_utc` and `allowed`. A key does not mean unlimited capacity, and rotating models does not add allowance.
- Stripping `free/` does not give a valid paid ID. Paid example from the vendor page: `deepseek-v4.1-flash` at $0.06 / $0.06 per million input / output tokens. A paid model needs explicit model and budget approval.
- **The founder's reported 9M-token allowance is unverified.** The only authoritative source is the account's subscription endpoint, which needs the key. It was not called.

Worked estimates for planning only (not measured):

| Case | Allowance per call | Calls from 9M tokens |
| --- | --- | --- |
| Worst-case reservation (16,000 in + 600 out, weight 3) | 49,800 | about 180 |
| Typical call (about 1,000 in + 300 out, weight 3) | about 3,900 | about 2,300 |

The worst-case figure is why the reservation must be token-weighted, and why the current micro-USD reservation (0 for a free model) cannot protect the allowance.

Read-only verification the founder can run without spending allowance (do not paste the key into chat; use an environment variable and the vendor's documented balance and subscription endpoint): confirm `tokens_remaining`, `resets_at_utc`, `allowed` and that the chosen model reports `allowFree: true`.

## 6. Defects found and fixed on the reconcile branch

| ID | Defect | Fix | Test |
| --- | --- | --- | --- |
| B1 | `runtime.server.ts` called `env.MENTOR_QUOTA.get("mentor-quota")`. A real `DurableObjectNamespace.get` takes an id from `idFromName`, not a string, so the production path would throw. The old test hid this by mocking `get` with a string. | Resolve the stub via `idFromName` then `get`, inside a guard that returns null (fail closed) on a missing or malformed binding | `runtime.test.ts` now mirrors the real contract; `integration-audit.test.ts` covers missing, malformed and throwing bindings |
| B2 | A non-free model with prices left at 0 passed composition while reserving 0 micro-USD, so a paid model could bill the wallet unmetered | Composition returns null unless the model starts with `free/` or both prices are above 0 | `integration-audit.test.ts` |

Not fixed because they need decisions or infrastructure: items in section 7.

## 7. Remaining requirements to activate online inference safely

Do not enable until every item is complete and the founder approves in writing.

1. Verify the APInex account: model ID, `allowFree`, `tokens_remaining`, `resets_at_utc`, overage behaviour, retention, subprocessors.
2. Build the quota store: a Durable Object class (with migration) exported from a custom worker entry that wraps the OpenNext worker, bound as `MENTOR_QUOTA`. It must apply per-subject minute and day limits and a **global weighted-token and micro-USD ceiling** atomically, and keep reservations on timeout. Add a concurrency test.
3. Decide how it relates to M9.5: one ledger, not two.
4. Build session issuance from a trusted server path tied to real identity or an explicit rollout invite. Until it exists nobody can authenticate, which is the safe state.
5. Pin the production model to an approved catalog ID list and reject others, not only the `free/` prefix check.
6. Add semantic or sampled human review of general-model answers. General mode stays off until educators approve it.
7. Add Mentor telemetry: refusals, quota rejections, provider errors, tokens and allowance used, with alerts.
8. Set Worker secrets (`APINEX_API_KEY`, `MENTOR_SESSION_SECRET` of at least 32 random bytes) with Wrangler; keep `MENTOR_KILL_SWITCH=true` until go-live; retire the legacy `apinex` secret name.
9. Run one founder-approved synthetic call on staging; record real `usage` fields and compare with the vendor ledger. Keep the 1 to 5 call cap and no retry.
10. Staging soak with cost monitoring; production flag last. Rollback: set `MENTOR_KILL_SWITCH=true` (instant) or `MENTOR_BROWSER_ENABLED=false`.

## 8. Test results

Run on the reconcile branch, Windows, Node with project lockfile (`npm ci`).

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `npx vitest run` (full) | Pass: 190 passed, 1 skipped (the synthetic live test, gated off by design), 31 files |
| `npm run build` | Pass |
| Chromium Playwright, all 34 e2e (Task 8, saved lives, episodes, opening animation, Lab, Academy, Mentor M1, M9 changes) | Pass, re-run after merging `main` at `96d7484`. Mobile project not run. |
| Full Vitest after merging `main` | Pass: 255 passed, 105 skipped (independent-review suites gated off by design, plus the synthetic live test) |
| Mocked inference: `integration-audit.test.ts` (11) | Pass: gates, forged cookie, origin, rollout, order, citations, quota exhaustion and outage, hostile output, provider failure, zero-price guard |
| Real provider calls | **None** |

## 9. Recommended next technical action

After the founder verifies the APInex allowance (section 5), replace PR #10 with this reconcile branch (or merge it) with approval, then build the token-weighted Durable Object quota store (section 7, item 2) on its own branch. That is the single blocker that cannot be tested with mocks alone. Resolve the four-file conflict with the M9 chain after M2 lands, not before.
