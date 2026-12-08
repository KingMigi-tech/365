# Mentor baseline (M9.0)

7 December 2026 · branch `feat/mentor-m9-0-baseline` from `main` at `8f3d61b` (Task 8 merged).

This document records how the AI Mentor behaves today, the defects fixed in M9.0, and the recommended architecture for memory, retrieval, web research and YouTube research. It does not implement M9.1. Nothing here was merged or deployed.

`docs/AI_MENTOR_ROADMAP.md`, named in the M9.0 brief, does not exist in the repository. This baseline uses `AGENTS.md`, `docs/JOURNEY_CONTINUITY.md`, `docs/AI_MENTOR_ARCHITECTURE.md`, `docs/AI_MENTOR_STAGE_C.md`, `docs/MENTOR_M1.md` and `docs/VIDEO_LEARNING_RESEARCH_SPIKE.md`. The roadmap should be added before M9.1 so the module numbering has a source of truth.

## 1. Current state on `main`

The Mentor is an **offline, extractive tutor**. It answers by selecting whole passages from published Academy lessons and authored quizzes. It does not generate text, call a model, store anything or change game state.

| Surface | Entry point | Context given to the Mentor |
| --- | --- | --- |
| Academy | `✦ Mentor` dialog on published, unlocked lessons | Current lesson only; answers are pinned to it |
| Market Lab | Inline "Mentor workspace" | Revealed session and last close only; future prices, notes and orders excluded |
| Life (`/world`) | `✦ Mentor` dialog | Frozen, reconciled projection (cash, one recorded bill); private names excluded |

Production (`https://miguel-365.miguel365.workers.dev`, version `33b22075`) serves this offline Mentor. Live teaching is **off** in production, as the founder requested.

### Working

- Offline answers with lesson citations, follow-ups (Explain simply, Another example, Go deeper, Test me), quizzes, hints and answer feedback.
- Scope refusals for trading recommendations, profit guarantees, prompt injection, key requests and requests to change balances or rewards.
- Strict request and response schemas, plus a stale-response guard: an answer that arrives after the conversation moved on is discarded.
- 20-second client timeout, a 24-message session limit, and session-only chat with nothing written to `localStorage`.
- Focus trapping in the dialog, and protection from episode hotkeys while the Mentor has focus.
- Explicit "Unavailable" state with an offline retry when Live is requested.

### Incomplete (by design, not defects)

- **Live teaching is never available in the browser.** `src/lib/mentor/runtime.server.ts` returns `null` even when `MENTOR_BROWSER_ENABLED=true`, so `POST /api/mentor/inference` always returns 503. Ticking "Request live teaching" therefore always produces "Live teaching is unavailable". This is the most likely cause of reports that messages "don't send" when Live is ticked. The secure runtime (session, quota, kill switch) exists only on the unmerged M2 branch ([PR #10](https://github.com/KingMigi-tech/365/pull/10)).
- **Knowledge covers only Days 1–7** (7 entries, 21 passages, 28 quizzes, about 5,000 characters). General finance questions such as "How do I budget?" return "insufficient knowledge".
- **No learner memory, accounts or database.** The Mentor forgets everything when the page reloads.
- **No web or YouTube research.** `web-evidence.ts` and `extensions.ts` define interfaces only.
- In Lab and Life, the Live checkbox stays disabled until a first offline answer selects a lesson, because the Live contract on `main` requires a `lessonId`.
- Live answers have no follow-up buttons of their own. The follow-up buttons keep using the last offline answer.

## 2. Message submission investigation

Each surface was exercised in a browser against the dev server, including the Lab while its market was streaming. Typed text survives the constant re-renders, and Send works.

| # | Finding | Status |
| --- | --- | --- |
| 1 | **Enter did not send.** The question box had no key handling; Enter only added a new line, so the Send button was the only way to submit. | Fixed |
| 2 | **Typed questions in Lab and Life stayed on the first lesson.** After one answer, every typed question was answered from that lesson. "How do candlesticks work?" after a diversification answer returned an ETF passage. | Fixed |
| 3 | **The Lab starter "How do candlesticks work?" found nothing.** Filler words ("do", "work") counted against the 50% match threshold, so the Day 6 candlestick lesson was never found. | Fixed |
| 4 | Ticking Live always fails with "Live teaching is unavailable" (see section 1). | Expected until secure Live is approved |
| 5 | "What is compound interest?" is matched to Day 3 because one of its two words ("interest") appears there. The answer is cited correctly but off-topic. | Open; needs better retrieval (section 5) |

### Fixes

- `src/components/mentor/MentorPanel.tsx`: Enter submits; Shift+Enter adds a line; text still being composed by an input method is not sent. The footer now reads "Name another concept to change topics" instead of "Clear to change topics".
- `src/lib/mentor/offline-session.ts`: outside a lesson, a typed question moves to the best-matching lesson only when the current topic is not among the relevant matches. Vague follow-ups ("Can you say that again?", "Tell me more") match nothing and stay on topic. Follow-up buttons, quizzes and Academy lessons are unchanged.
- `src/lib/mentor/retrieval.ts`: common filler words are added to the existing stop-word list.
- `eslint.config.mjs`: local `.worktrees/` checkouts are ignored. Previously, they made `npm run lint` fail locally.

## 3. API, authentication, database and deployment audit

| Area | Finding |
| --- | --- |
| Browser route `POST /api/mentor/inference` | Fail-closed. It checks origin, sign-in, a 4 KB body limit, lesson authorization, quota reservation, a 15-second provider timeout, output validation and citations restricted to the retrieved sources. Every dependency is unwired on `main`, so it always returns 503. |
| CLI pilot `POST /api/mentor/teach` | Disabled when `NODE_ENV=production` or `MENTOR_LIVE_ENABLED` is not `true`. It needs a test token, an allowlist of lessons and a request cap of 1–5. Local only. |
| Provider | APInex (`https://api.apinex.bond/v1/chat/completions`), model `free/deepseek-v4.1-flash`, maximum 600 output tokens. The key is used only on the server. |
| Secrets | `.env.local` defines `APINEX_API_KEY`, `APINEX_MODEL`, `APINEX_FREE_CONFIRMED`, `MENTOR_LIVE_ENABLED`, `MENTOR_TEST_TOKEN`, `MENTOR_APPROVED_LESSONS`, `MENTOR_MAX_REQUESTS`, `MENTOR_BROWSER_MAX_REQUESTS` and `MENTOR_BROWSER_ORIGIN` (names only; values not read). The Worker secret is named `apinex`; the code reads `APINEX_API_KEY`, so this must be reconciled before Live launches. No key reaches the client bundle. |
| Authentication | There are no learner accounts. M2 adds a signed pilot session cookie, which is not an identity system. |
| Database | None. `wrangler.jsonc` binds only static assets and a self-reference service: no D1, KV, R2, Vectorize or Durable Objects. Game saves live in browser `localStorage`, separately for each experience. |
| Deployment | Cloudflare Worker `miguel-365` through OpenNext. The production build passes with both mentor routes server-rendered on demand. Deployment is manual and requires founder approval. |

## 4. Baseline metrics

Measured on the development machine with the offline tutor. All numbers are for M9.0 on this branch.

| Metric | Value |
| --- | --- |
| Knowledge ingest | 5.6 ms for 7 entries |
| First load of the offline tutor module | 45 ms (Node); 47 ms for the first browser answer in dev |
| Answer latency, 200 offline requests | median 0.43 ms, 95th percentile 0.69 ms, maximum 12.7 ms |
| Tokens and cost | 0 input, 0 output, no cost (`offline-extractive-v1`) |
| Grounding on a 10-question probe | 8 grounded (one of them off-topic: compound interest), 1 insufficient (budgeting), 1 correctly refused (bitcoin advice) |

**Live baseline is not measured.** Measuring quality, latency or tokens for APInex needs real provider calls, which are not approved. The contract caps a request at 16,000 input tokens and 600 output tokens, with a 15-second timeout.

### Quality, in plain terms

Offline answers are accurate because they are verbatim lesson text, and every answer is cited. They are not conversational: the Mentor cannot rephrase, connect ideas across lessons, or use the learner's situation beyond showing it alongside. Coverage ends at Day 7.

## 5. Recommended architecture

These recommendations keep the existing seams (`KnowledgeRetriever`, `SemanticRetriever`, `ConsentedLearnerMemory`, `CurrentFactsSearch`, `prepareAcademyUpdate`) and add no dependency until each step is approved.

### Persistent memory

- Store memory on the server, keyed by a verified account. Never derive identity or permission from chat text.
- Use a Durable Object per learner (strongly consistent, co-located with the quota object M2 already requires), or D1 if cross-learner reporting is needed.
- Store **structured facts**: difficulty, objectives seen, misconceptions flagged by quizzes, and preferences. Do not store raw transcripts. Make memory opt-in with a consent version, expose "erase my memory" (`revokeAndErase`), and keep it separate from Academy, Lab and Life saves.
- Memory informs explanations only. It must never change ledgers, rewards or progress.

### Retrieval (RAG)

- Keep the published Academy as the only cited source. Versioned revisions (`prepareAcademyUpdate`) remain the update path, so the Mentor "gets smarter" by adding reviewed content, not by retraining.
- Extend ingestion beyond Days 1–7 as lessons are published.
- Add semantic search through the existing `SemanticRetriever` seam (Cloudflare Vectorize plus an embedding model), fused with the current lexical ranking. The existing 0.75 confidence floor and 250 ms timeout keep the lexical fallback. This addresses the compound-interest false match.
- Add light stemming (candle/candles/candlestick) before adding embeddings; it is cheap and testable.

### Web research

- Keep it server-only behind `CurrentFactsSearch`, with an approved domain list, query redaction, timeouts and its own quota.
- Label results as `live_web` evidence, displayed separately from Academy citations. Never merge them into lesson sources.
- Use it only for current facts (rates, dates, definitions that change). Never use it for buy or sell guidance.

### YouTube research

- Follow `docs/VIDEO_LEARNING_RESEARCH_SPIKE.md`: run video analysis as a separate content-operations pipeline, outside the Worker, only on videos The Journey owns or has written permission to process.
- Findings enter the knowledge base as reviewed revisions. Learner requests never trigger video downloads or video model calls.

### Live teaching

Merge M2 ([PR #10](https://github.com/KingMigi-tech/365/pull/10)) only after review, then enable it in stages: kill switch on, browser flag off, mock tests, one approved paid or free pilot with a budget, then a measured Live baseline added to this document.

## 6. Unresolved issues

1. `docs/AI_MENTOR_ROADMAP.md` is missing.
2. Live teaching cannot be tested end to end without approved provider calls, the M2 merge and a Durable Object quota binding.
3. Worker secret name (`apinex`) and code variable (`APINEX_API_KEY`) differ.
4. Offline retrieval still makes single-word false matches (compound interest).
5. Coverage stops at Day 7.
6. The status of [PR #10](https://github.com/KingMigi-tech/365/pull/10) is unclear after the founder's "no pr" message; it remains open and unmerged.

## 7. Recommendations for M9.1 (not started)

1. Add the roadmap document and confirm M9.1 scope.
2. Add stemming and a retrieval-quality test set (expected lesson per question) to the unit tests, so every retrieval change is measured.
3. Decide the account and session approach, since persistent memory and Live both depend on it.
4. Review and merge M2, then record a Live baseline with an approved, budgeted pilot.

## 8. Verification

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| Unit tests (`vitest`) | 173 passed in 27 files (171 before M9.0, plus 2 new) |
| `npm run build` | Pass |
| Mentor browser tests (`e2e/mentor-m1.spec.ts`), desktop and mobile | 16 passed, including the new Enter and topic-change test |
| Full browser suite (Playwright, desktop and mobile) | 68 passed |

New tests: Lab starter questions answer from the correct lessons; a typed question changes topic while vague follow-ups and follow-up buttons do not; Enter sends and Shift+Enter adds a line.

## 9. Independent M9.0 review (7 December 2026)

Reviewed commit `4aef08a` against `8f3d61b`. Authorization: the founder requested an independent review, independent tests and regression tests for confirmed defects, explicitly excluding merge, deployment and module advancement. Only review tests and this review record were added; application behavior was not changed. No approval of M9.1, content, infrastructure or deployment is inferred.

**Verdict: not ready to sign off M9.0 or advance to M9.1.** Topic switching is only partially fixed, abstention still depends on conversation history, and the requested roadmap remains absent. Resolve the findings or explicitly accept/defer them against an agreed M9.1 scope before advancing. No critical or high severity defect was confirmed in this bounded review. The medium findings below are existing retrieval weaknesses left unresolved by M9.0, not newly demonstrated security regressions.

### Findings

| ID | Severity | Location | Reproduction and impact |
| --- | --- | --- | --- |
| R1 | Medium | `src/lib/mentor/offline-session.ts:15`; `src/lib/mentor/product.test.ts:56` | After diversification (`day-02`), ask "What is a stock?". The old lesson remains selected instead of the stock lesson (`day-01`), because any appearance of the old lesson among the three hits overrides the best match. The new product test explicitly preserves this behavior by grouping this concrete topic question with vague follow-ups. The claim that typed topic switching is fixed needs narrowing. |
| R2 | Medium | `src/lib/mentor/offline-session.ts:13` | After diversification, ask "Explain like I'm 10: candlesticks". The action correctly becomes `simplify`, but the answer is still from `day-02`, not `day-06`. Topic selection is gated on the inferred action being `explain`, confusing a typed style request with a context-preserving action button. Separate explicit button actions from typed questions that name a topic. |
| R3 | Medium | `src/lib/mentor/offline-session.ts:15`; `src/lib/mentor/tutor.ts:32` | After diversification, "How do I budget?" returns `grounded` with an unrelated passage. Empty search results preserve the previous knowledge ID, and the tutor trusts that ID without checking relevance. The baseline's statement that budgeting returns insufficient knowledge holds only without a prior topic. Distinguish vague follow-ups from unsupported new topics and abstain on the latter. |
| R4 | Medium | `src/lib/mentor/retrieval.ts:47` | A fresh "What is compound interest?" returns `grounded` from the bond lesson. Matching only "interest" satisfies the 50% lexical coverage threshold. Cursor correctly reported this existing defect; a citation proves provenance, not relevance. Add negative retrieval cases before relying on embeddings or expanding coverage. |
| R5 | Medium | `docs/mentor-baseline.md:7` | `docs/AI_MENTOR_ROADMAP.md` is still absent. M9.1 has no supplied authoritative scope or acceptance criteria. This is a planning/sign-off blocker, not a runtime defect; the reviewer has not invented a replacement roadmap. |
| R6 | Low | `docs/mentor-baseline.md:86` | "Offline answers are accurate because they are verbatim lesson text" overstates the evidence. The corpus is marked authored, with no independent review, and R1-R4 show irrelevant answers can be labelled grounded. Describe extractive provenance separately from accuracy and relevance. |

R1-R3 reproduce in both Lab and Life. Academy pinning and explicit follow-up buttons remain intentional. The smallest correction is to distinguish explicit follow-up intent from a newly named topic, select the strongest sufficiently supported topic, and abstain on unsupported topics without changing Academy scope, saves or rewards. That correction was not implemented as part of this review.

### API, security and architecture assessment

- Confirmed the browser runtime always resolves to null, even with its enable flag. The inference route fails closed. The CLI route rejects production before authentication or provider dispatch. M9.0 changes neither route, dependencies nor hosting bindings.
- Inspected origin checks, server authentication/authorization callbacks, bounded request parsing, quota reservation before inference, timeout cancellation, citation validation, output-review hook and sanitized errors. Existing mock tests passed. These are interface-level protections, not proof of a functioning production identity, durable budget or output safety implementation.
- No new exploitable security vulnerability, secret exposure, save mutation or reward path was confirmed. Browser rendering uses text and schema-constrained citations. Built `.next/static` assets contained none of the searched APInex endpoint, key-variable, pilot-token or provider-system-prompt markers. Actual secret values were not read or searched.
- Memory and web search remain uninstalled contracts. The corpus is client-side and fixed at build time; adding semantic search alone will not correct the current topic-pinning and abstention policy. Any future memory service still needs verified identity, consent enforcement, correction/export/erasure and retention implementation. A per-learner object alone cannot enforce a global spend cap; preserve the single atomic global/subject quota requirement in `browser.server.ts`.
- Cursor's deployed version, live Worker secret name, current PR #10 status and timing measurements were not independently verified against external services. In particular, the claimed `apinex` secret-name mismatch is an activation item requiring infrastructure evidence, not a confirmed M9.0 runtime defect. No live provider requests were made.

### Independent validation

| Check | Result |
| --- | --- |
| Existing unit suite before review additions | 173 passed, 27 files |
| Added `src/lib/mentor/m9-review.test.ts` | 7 reproducible failures: R1-R3 on both Lab/Life, plus R4. Tests assert desired behavior and are intentionally left failing for the implementation owner; none are skipped or marked expected-failure. |
| TypeScript and ESLint | Passed |
| Production Next.js build | Passed; 48 generated pages, both Mentor API routes dynamic |
| OpenNext Cloudflare build | Passed; `.open-next/worker.js` generated. Tool warned of incomplete Windows support and emitted a nonfatal sandbox log-directory EPERM. This is packaging evidence, not a deployed Worker/runtime smoke test. |
| Mentor Playwright suite | 16 passed across desktop Chromium and Pixel 5, including Enter/Shift+Enter, offline retry, context isolation, safe mock rendering and existing save/progress checks |
| Visual inspection | Reviewed generated Lab desktop/mobile screenshots; no new layout defect identified. Test-generated tracked screenshot changes restored. |
| Diff whitespace | Passed |

The full 68-case browser suite was not independently rerun; only the relevant 16-case Mentor suite was. No IME-specific browser automation or live Cloudflare runtime test was performed. No merge, deployment, M2 integration or M9.1 implementation occurred.

### Follow-up

The founder later requested Module M9.1. `docs/AI_MENTOR_ROADMAP.md` was added (R5). Retrieval findings R1–R4 remain open and are deferred to M9.2; their regression tests are skipped until then. See `docs/MENTOR_M9_1.md`.
