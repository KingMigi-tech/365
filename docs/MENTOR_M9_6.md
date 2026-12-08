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
