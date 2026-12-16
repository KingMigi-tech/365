# AI Mentor independent release audit — 8 December 2026

**Recommendation: NO-GO for wider release or activation of the M9 research stack.** The existing offline Mentor remains usable in its current narrow role. The roadmap previously described M9.0–M9.7 as “done on branch”; that is implementation status, not evidence that the independent acceptance gates passed or that the founder approved release. M9.8 account-backed sync and M9.9 live activation are not started. No merge or deployment was performed in this audit.

### Remediation follow-up — 16 December 2026

Branch `fix/mentor-final-remediation` addresses high-severity in-process defects from this audit (web citations on integrated replies, authoritative master/knowledge flags, memory isolation/correction protection, browser usage reconcile, cache receipts, hard-cap clamp, RAG labeled recall ≥85%). Mentor unit suite on that branch: **271 passed, 1 skipped**. Typecheck, lint and `next build` pass. Shared multi-isolate budget and account-backed memory isolation remain open (M9.8/M9.9). M9.3/M9.4 providers stay fail-closed. **Still NO-GO for merge/deploy without founder review of the remediation PR.**

## Scope and reproducibility

Reviewed `docs/AI_MENTOR_ROADMAP.md`, `docs/mentor-baseline.md`, module reports M9.1–M9.7, current code and branch `feat/mentor-m9-7-final-integration`. Commands ran locally against the current checkout, without live provider calls or external video ingestion.

| Check | Result | What it proves |
| --- | --- | --- |
| Full Vitest default run | **242 passed, 107 skipped**, 43 files | Green smoke/unit/integration path; does **not** include skipped acceptance gates |
| Five independent acceptance suites, temporarily enabled | **67 passed, 42 failed**; JSON: `docs/mentor-final-audit-acceptance-results.json` | Open M9.1–M9.5 quality and safety gates remain reproducible; original skip markers were restored after the run |
| New M9.7 integration gates, temporarily enabled | **0 passed, 3 failed**; JSON: `docs/mentor-final-audit-integration-results.json` | Web citations and feature-flag behavior fail in the unified service; tests remain documented as skipped release gates |
| Full Playwright default run, desktop and Pixel 5 | **76 passed, 14 skipped** | Offline Mentor, Academy, Lab, Life, saves, episode flows, navigation and mobile layouts work in the tested browser environments |
| M9.1 Chromium browser acceptance, temporarily enabled | **3 passed, 4 failed** | Restart persistence passed; same-profile privacy, stale-tab erasure, immediate memory display and preference restoration failed |
| TypeScript, ESLint, `next build`, OpenNext Cloudflare build | **Pass** | Code compiles and produces `.open-next/worker.js`; no Cloudflare production runtime or deployment smoke was exercised |

The first full browser run found three M9.7 mobile test assertions aimed at deliberately collapsed context and one ambiguous dashboard text locator. The test steps were corrected to open context and use a unique locator. The final full run then passed 76/76 non-skipped cases. Playwright rewrote three tracked screenshot artifacts; they were restored to their initially clean state.

## Capability versus M9.0 baseline

| Capability | Original M9.0 | Current branch | Release evidence and limitation |
| --- | --- | --- | --- |
| Offline Mentor | Extractive Day 1–7 Academy passages, citations, quizzes and read-only Lab/Life context | Same core teaching with RAG topic selection, unified surface service and dashboards | Desktop/mobile and gameplay regression tests pass; still not a broad financial tutor |
| Persistent memory | None; chat session only | Opt-in browser `localStorage` records and local relevance search | 12/20 independent multi-session recall cases passed (60%, below 90% gate); Chromium 3/7 acceptance; no verified account isolation or server durability |
| Knowledge retrieval | Seven Academy entries and lexical matching | Local hash-vector/lexical corpus with document lifecycle | 30/42 relevant-lesson recall (71.4%, below 85% gate); cited excerpt support is strong for selected authored passages, but answer coverage is limited |
| Web research and source verification | None | Disabled by default, provider seam and allowlisted snippet pipeline | Mocked citation support 4/16 grounded answers (25%, below 95% gate); pages are not fetched and fabricated/stale/broken snippets can be treated as supported |
| YouTube/visual analysis | None | Disabled provider-independent schema and mock extractor | No production video downloader, frame sampler or multimodal model; ten synthetic fixtures pass, five of 19 independent video tests fail; it cannot establish visual content from real media |
| API budget | Zero provider use | In-memory reservation ledger and dashboard | Six of nine independent budget gates fail; browser provider usage is not reconciled, cross-isolate cap is not enforceable; no real billed-token comparison |
| Evaluation | M9.0 ten-question probe, 8 grounded with one off-topic answer | 15-item dashboard benchmark reports 100% for baseline and candidate | Baseline and candidate both call current `teachOffline`; independent 13-item paired probe gives M9.0 replay 9/13, current RAG 10/13, RAG+memory 10/13, mocked web composition 11/13. These are small, fixture-based results, not a release accuracy estimate |

No model weight update or retraining pipeline exists. Application memory, retrieval, research and API usage must not be described as model retraining.

## Severity-ranked findings

| Severity | Finding | Evidence / impact |
| --- | --- | --- |
| **High** | Two people sharing a browser profile can see the same personal memory; an open tab can restore erased records. User identity is a browser-local subject ID, without account authentication. | `src/lib/mentor/memory/store.ts:64-94,153-181`; `src/lib/mentor/memory/service.ts:118-127`; browser B03/B04 failed. **Zero cross-user leakage is not established.** |
| **High** | Web research can present an unsupported or stale financial claim as grounded with a regulator-looking URL. Destination pages are never fetched. | `src/lib/mentor/research/provider.ts:34-83`, `verify.ts:87-100`; 4/16 mocked grounded citations supported; Q13–Q24 failed. |
| **High** | The unified service drops `ResearchAnswer.citations` when copying web text into a `TutorResponse`. It says citations are “below” while returning none. The browser panel never injects a server research provider, so actual user traffic does not exercise the advertised web path. | `src/lib/mentor/research/resolve.ts:52-65`; `src/lib/mentor/integration/service.ts:74-87`; `src/components/mentor/MentorPanel.tsx:84-94`; integration acceptance failed. |
| **High** | Browser inference reservations are not committed against reported provider usage; separate Worker instances have separate budget ledgers. Missing/malformed usage and over-reservation can break the accounting guarantee. | `src/lib/mentor/browser.server.ts:79-86`; `src/lib/mentor/budget/manager.ts:68,127,213`; six of nine budget gates failed. Live is off today, so this is an activation risk, not an observed bill. |
| **High** | Unverified video advice can enter a knowledge proposal through a transcript-derived concept, and a provider can claim visual evidence without asset permission. | `src/lib/mentor/video/analyze.ts:35-55`; `proposals.ts:9-15`; `orchestrator.ts:118-125`; five independent video gates failed. Searchable promotion still needs a separate approval. |
| **Medium** | RAG recall is below its quality gate, and the teaching path still cannot use newly approved external education as an authored answer. | `src/lib/mentor/retrieval.ts:55-88`; `src/lib/mentor/offline-session.ts:39-75`; 30/42 recall. |
| **Medium** | Explicit learner corrections can be overwritten by later lower-confidence assumptions; a saved difficulty preference reopens as “beginner.” | `src/lib/mentor/memory/store.ts:153-181`; unit R17–R20 and browser B07 failed. |
| **Medium** | Master-off still computes a grounded reply and updates short-term context; `knowledgeRetrieval=false` still retrieves Academy content. The UI blocks sending when master-off, but the service flags are not authoritative. | `src/lib/mentor/integration/service.ts:45-46,98-105`; three new integration release gates failed. |
| **Medium** | The evaluation baseline is the current tutor under a historical label; public holdouts, loose content-cue scoring, citation-count scoring and missing-usage-as-zero inflate metrics. | `src/lib/mentor/eval/adapter.ts:20-42`, `datasets.ts:10-165`, `scoring.ts:24-45`; see M9.6 independent audit. |
| **Medium** | Rollback is incomplete as a demonstrated operational procedure: flags can disable UI asks but do not stop the unified service; browser memory remains in local storage; budget/evaluation stores are process-local. No deployed canary or rollback exercise exists. | `docs/MENTOR_M9_7.md:69-78`; `src/lib/mentor/integration/service.ts:45-60`; `src/lib/mentor/budget/runtime.server.ts:35-39`. No migration reversal is needed for M9.7. |
| **Low** | Feedback POST has no authentication, request-size limit or persistent review trail; it stores supplied question/response text in process memory. | `src/app/api/mentor/feedback/route.ts:6-29`; `src/lib/mentor/eval/runtime.server.ts:8-16`. Add bounds and privacy controls before broad collection. |

## Performance and compatibility

An interleaved, warmed 100-call Node probe on the same question measured the M9.0 retrieval replay at **0.405 ms median / 0.545 ms p95** and current RAG teaching at **1.133 ms median / 1.790 ms p95** (`docs/mentor-final-audit-latency.json`). This is a roughly 2.8× median CPU-path increase, still under 2 ms p95 locally. It excludes React rendering, slower phones, network, live provider latency and multi-isolate contention. Full desktop and Pixel 5 browser tests passed after the test corrections; this establishes basic responsiveness and layout, not a production device performance budget.

Cloudflare OpenNext packaging completed on Windows with its stated Windows-compatibility warning. No live inference, search, media processing, multi-isolate budget coordination, secrets binding, staged rollout or production rollback was exercised. M9.7 adds no schema migrations; local memory survives code rollback unless the learner erases it. The current rollback note should therefore be treated as a plan, not verified readiness.

## Release gate

Keep the existing offline Mentor in its narrow, read-only mode. Do not enable web, video or live flags, merge this branch, or widen release on the current evidence. Before a GO decision: resolve memory isolation and erasure, reach the stated 90% recall and 85% RAG recall gates, achieve at least 95% citation support on fetched and claim-checked sources, carry citations through the integrated response, prove a real authorized video provider with timestamp validation, enforce a durable atomic budget with actual usage reconciliation, fix the master/knowledge flag behavior, run a blind evaluation with a true historical baseline, and rehearse staging rollback. Re-run the unskipped acceptance suites and the full browser suite after those changes.
