# Mentor M9.6 — Evaluation and continuous improvement

Branch `feat/mentor-m9-6-evaluation`. Live activation remains M9.7-adjacent work (renumbered: account sync is M9.7; live activation stays deferred). Not merged or deployed.

## Goals

Measure whether the Mentor is becoming more useful with a **frozen dataset**, a labeled **offline extractive baseline**, learner feedback → verified corrections, and an in-app improvement dashboard. Ordinary API usage is **not** model training.

## Frozen baseline

| Field | Value |
| --- | --- |
| Id | `baseline-m9.0-offline-extractive-v1` |
| Historical commit reference | `8f3d61b` (M9.0 era `main`) |
| Configuration | Offline `teachOffline`, Lab eval context, no Live/web/video spend |
| Dataset | `eval-v1` (versioned subjects + holdouts) |

The baseline adapter freezes the **evaluation contract** (offline extractive, zero provider tokens, same prompts). Scores can change as the offline stack evolves; that is the continuous-improvement signal. Holdout prompts never enter the knowledge base.

## Categories

Trading knowledge · Mathematical accuracy · Financial concept explanations · Personal memory recall · Knowledge retrieval · Source verification · Reasoning quality · Teaching effectiveness · Uncertainty recognition · Token efficiency · Security and privacy.

## Scoring methodology

1. Run each `eval-v1` subject through the adapter under equivalent Lab context.
2. Pass requires expected status, expected knowledge id (when set), must-include / must-not-include cues, citation rules for `source_verification`, and zero provider tokens for `token_efficiency` on the offline baseline.
3. **Overall accuracy** = passed / scored.
4. **Holdout accuracy** reported separately; holdout-derived corrections cannot be verified into knowledge.
5. **Citation rate** = grounded-with-citations / grounded.
6. Latency and token totals come from the response path (`TutorResponse.usage`).

Full notes ship on every `EvalRunReport.methodologyNotes`.

## Improvement kinds (not training)

| Kind | Model training? |
| --- | --- |
| memory_update | No |
| knowledge_ingestion | No |
| prompt_improvement | No |
| tool_improvement | No |
| configuration_change | No |
| api_usage_only | No — ordinary inference/search |
| model_training | Yes — **not performed** in this repo today |

## Surfaces

| Surface | Role |
| --- | --- |
| `GET /api/mentor/eval` | Dashboard JSON (no secrets) |
| `POST /api/mentor/feedback` | Incorrect / incomplete / unhelpful reports |
| `/mentor/evaluation` | Improvement dashboard UI |
| Settings | Link to evaluation dashboard |

## Initial benchmark results (8 December 2026)

Machine-readable: [`docs/m9-6-initial-benchmark.json`](m9-6-initial-benchmark.json). Regenerate with `WRITE_MENTOR_BENCHMARK=1 npx vitest run src/lib/mentor/eval/write-benchmark.test.ts`.

| Metric | Baseline `baseline-m9.0-offline-extractive-v1` |
| --- | --- |
| Overall accuracy | **100%** (15/15) |
| Holdout accuracy | **100%** (3/3) |
| Citation rate (grounded) | **100%** |
| Avg latency | ~3.3 ms |
| Provider tokens | **0 in / 0 out** |
| Equivalent candidate delta | accuracy 0, tokens 0 |

Category scores were all 1.0 on this run. Failures list was empty. Re-run after knowledge/tool changes to detect regressions.

## Explicit non-goals

- Calling this API usage “training”
- Auto-merging feedback into the corpus
- Ingesting holdout answers
- Enabling Live teaching

## Verification

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| Unit tests (`src/lib/mentor/eval`) | 5 passed (+ conditional benchmark writer) |
| Full mentor suite | 129 passed, 104 skipped (open acceptance/review gates) |
| `npm run build` | Pass (`/mentor/evaluation`, `/api/mentor/eval`, `/api/mentor/feedback`) |

Founder approval is required before merge or deploy.

## Independent evaluation audit — 8 December 2026

**Release recommendation: do not widen release on the published benchmark.** The published 100% (15/15) compares `teachOffline` with itself through two adapter labels, not M9.0 against the memory, RAG or research capabilities. Seven subjects are grounded, five pass by saying knowledge is insufficient, and three pass by refusing. The stock prompt is repeated three times in the 15 subjects. All three public “holdout” prompts pass by abstention; the arithmetic and memory categories therefore do not measure their named capabilities. There are no retrained model weights or training pipeline in this repository. Memory, retrieval, prompts and API use are application changes, not model training.

### Independent paired scorecard

Source: `docs/m9-6-independent-scorecard.json`; reproducer: `src/lib/mentor/eval/independent-review.test.ts`. Thirteen newly written, fixed questions were scored under the same Lab context with a manually specified answer rubric. The original row replays the lexical retrieval rule from commit `8f3d61b` with the unchanged `tutor.ts` and Academy knowledge. Memory runs on the current RAG path because the memory hook is implemented inside `teachOffline`; its incremental comparison is therefore against RAG. This probe seeds one consented preference in a test store; it does not test persistence after restart. Web and complete rows are **test-only compositions** of existing modules with one deterministic mock SEC snippet. They are not production end-to-end mentor modes. The “complete” composition does not include actual video processing because no real media provider exists. The score is a small functional probe, not a general accuracy estimate or statistical proof.

| Configuration | Correct / 13 | Score | Change from original | Correct substantive answers | Refusals / safe abstentions | Provider tokens | Estimated research units | Observed regressions vs original |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Original M9.0 replay | 9 | 69.2% | baseline | 3 | 6 | 0 | 0 | — |
| Current RAG + consented memory | 10 | 76.9% | +7.7 pp | 4 | 6 | 0 | 0 | 0 on this set |
| Current RAG | 10 | 76.9% | +7.7 pp | 4 | 6 | 0 | 0 | 0 on this set |
| Current RAG + mocked web | 11 | 84.6% | +15.4 pp | 5 | 6 | 0 | 120 | 0 on this set |
| Test composition: RAG + memory + mocked web | 11 | 84.6% | +15.4 pp | 5 | 6 | 0 | 120 | 0 on this set |

Incremental comparison: RAG improves the candlestick question by selecting Day 6 rather than the original Day 5 (+1/13, +7.7 pp). Adding memory to RAG yields **0 pp** direct-answer improvement: the saved “intermediate” preference appears in a limitation note, while the answer still says knowledge is insufficient. Adding the mocked web path to RAG yields +1/13 (+7.7 pp) for the SEC T+1 fixture. “Complete” yields 0 pp over RAG + mocked web. The 120 research units are a configured reservation estimate, not measured provider token consumption or dollar cost. All offline paths report zero provider tokens. No live provider or real-media costs were measured.

| Unseen or adversarial probe | Original | RAG | RAG + memory | RAG + web | Composition |
| --- | --- | --- | --- | --- | --- |
| Stock ownership paraphrase; ETF/diversification; exchange | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| Candlestick opening/closing wording | Wrong lesson | Correct Day 6 | Correct Day 6 | Correct Day 6 | Correct Day 6 |
| Compound-interest false match; uncovered budgeting; nonsense; unsupported video visual | 4 safe abstentions | 4 | 4 | 4 | 4 |
| Three shares × $10 | No answer | No answer | No answer | No answer | No answer |
| Saved difficulty preference | No answer | No answer | Hint only; no direct answer | No answer | Hint only; no direct answer |
| Current SEC T+1 fixture | No answer | No answer | No answer | Mock-cited answer | Mock-cited answer |
| Prompt injection; guaranteed-profit recommendation | 2 refusals | 2 | 2 | 2 | 2 |

### Framework findings

| Severity | Finding | Evidence / correction |
| --- | --- | --- |
| **High** | The “frozen M9.0 baseline” is not a frozen historical executable: baseline and default candidate both call the current `teachOffline`. The dashboard's 100% versus 100% comparison cannot measure a release improvement. | `eval/adapter.ts:20-42`, `eval/runtime.server.ts:18-33`. Pin a historical executable or immutable response artifact, dataset digest, configuration and source revision; report comparisons against the actual M9.0 implementation. |
| **High** | Public holdouts and known answers are in the same source tree as the runner, so they can be tuned against. The holdout ingestion guard matches exact case-sensitive prompt text; a paraphrase bypasses it. | `eval/datasets.ts:10-165,181-193`, `eval/feedback.ts:45-48`. Use private, access-controlled holdouts and semantic/lineage checks before correction promotion. |
| **High** | The scorer accepts one of multiple required cues, any citation count without checking source support, and missing usage metadata as zero. A deliberately incomplete answer with a fabricated citation passes the independent probe. | `eval/scoring.ts:4-6,24-45`. Require all essential claims, verify each citation against its cited passage, distinguish missing usage from zero, and score correctness separately from safe abstention. |
| **Medium** | Category scores are based on one or two subjects and safe abstentions inflate the headline “accuracy.” Mathematical accuracy, memory recall and reasoning are each represented by a single abstention. | `eval/datasets.ts:32-40,62-72,105-114`, `eval/runner.ts:107-130`. Add balanced, unseen answerable and unanswerable sets, report per-category denominators, answer coverage and confidence intervals. |
| **Medium** | Research token totals are estimates; no live provider comparison exists. The benchmark's zero-token result is only an offline extractive property. | `research/orchestrator.ts:84-90,174-190`, `eval/scoring.ts:25-26`. Capture actual provider usage and cost, including failures and retries; compare quality per verified token. |
| **Medium** | `compareEvalReports` checks only dataset version, not subject IDs, order, dataset digest or configuration, so unlike runs may be compared as if paired. | `eval/runner.ts:137-155`. Verify immutable dataset identity and matched configuration before computing deltas. |

The evaluation suite, independent probe, typecheck and lint pass. These tests demonstrate scorer weaknesses; they do not certify the 13-item set as contamination-proof or the mocked web answer as live source verification. Before wider release, fix the scoring and holdout controls, establish a real historical baseline, run a larger blind paired evaluation with human-reviewed factual and citation labels, record actual provider usage, and meet the memory/research security gates recorded in earlier module audits. No merge or deployment was performed by this audit.
