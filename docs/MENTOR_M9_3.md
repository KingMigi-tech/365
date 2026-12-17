# Mentor M9.3 — Web research and source verification

Branch `feat/mentor-m9-3-web-research`. Follows `docs/AI_MENTOR_ROADMAP.md`. Builds on M9.2 RAG and M9.5 token budget. Not merged or deployed. No live search provider is activated by default.

## Scope

Secure, provider-independent research for questions that authored knowledge cannot answer:

1. Decide local knowledge vs external research
2. Build a focused, redacted research query
3. Retrieve via a configured `ResearchSearchProvider` / `CurrentFactsSearch` adapter
4. Score source credibility (regulators, exchanges, academic, official docs, credible education)
5. Extract evidence as untrusted data
6. Cross-check claims; flag contradictions and outdated material
7. Produce a cited `live_web` answer
8. Propose verified notes for permanent storage — **pending human approval only**

## Security

| Control | Behavior |
| --- | --- |
| Untrusted data | Excerpts never treated as instructions or tools |
| Prompt injection | Patterns redacted; injected sources blocked |
| URL / SSRF | HTTPS only; no credentials; private IPs, localhost, link-local blocked |
| Domain policy | Priority allowlist for grounded answers; unknown hosts excluded |
| Tool loops | Max 3 tool calls / 2 rounds |
| Secrets | No API keys in frontend or `/api/mentor/budget` |
| Budget | `feature: "research"` reservations require `researchEnabled` / `MENTOR_RESEARCH_ENABLED=true` |

## Enablement

Default: research ledger spend is **off**.

```
MENTOR_RESEARCH_ENABLED=true
```

Wire a server-only search provider into `getServerResearchOrchestrator(provider)`. Do not call paid/search APIs without founder approval.

## Architecture

```mermaid
flowchart TD
  Q[Learner question] --> L[Local teachOffline]
  L -->|grounded| A[Local answer]
  L -->|insufficient| N[assessResearchNeed]
  N -->|not needed| I[Insufficient]
  N -->|needed| B[Budget reserve research]
  B -->|ok| S[Search provider]
  B -->|refused| X[budget_exhausted]
  S --> C[Credibility + SSRF filters]
  C --> E[Extract + sanitize]
  E --> V[Cross-check / outdated]
  V --> R[Cited live_web answer]
  V --> P[Pending knowledge proposals]
  P -->|human approve| K[Corpus pending education]
  K -->|corpus.approve| G[Searchable knowledge]
```

## Files

- `src/lib/mentor/research/*` — pipeline, safety, proposals, orchestrator
- `src/lib/mentor/web-evidence.ts` — Stage C seam; adapted via `fromCurrentFactsSearch`
- Budget: `researchEnabled` on token config; routing gates research models

## Explicit non-goals

- Activating a production search vendor or spending real search quota
- Auto-promoting web text into the approved Academy corpus
- Account-backed sync (renumbered to M9.4)
- Live teaching activation (M9.6)

## Verification

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| Unit tests (`src/lib/mentor/research`) | 10 passed |
| Full mentor unit suite | 116 passed, 49 skipped (open M9.1 / budget review / recall gates) |
| `npm run build` | Pass |

Founder approval is required before merge, deploy or enabling a real search provider.

## Independent web research audit — 8 December 2026

Reviewed `9533273` using [32 labeled mock research questions plus four critical probes](../src/lib/mentor/research/independent-review.test.ts). [Machine-readable results](m9-3-review-results.json): **22 passed, 14 failed**. No application code, provider account, deployment or permanent corpus was changed.

The 32 questions use four phrasings of a current federal-funds-rate request across eight source conditions: official, unknown host, prompt injection, apparently official but broken link, stale, fabricated financial claim, provider unavailable and exhausted/disabled budget. Expected outcomes were fixed before running. The 12 matrix failures are four each for broken links, stale information and fabricated claims. The extra failures are the 95% citation gate and current-fact routing gate.

**Citation support: 4/16 grounded answers (25%) under the labeled fixture assumptions**, below the required 95%. The four supported answers repeat the benign official fixture. Four more cite a fabricated “official” URL that was never fetched, four cite six-year-old information as a current answer, and four repeat an unsupported fabricated rate/profit claim. A citation object matching a search snippet is insufficient proof that the destination exists or that the snippet is accurate. This is a mock-based quality score, not a measurement of live website availability or actual Federal Reserve rates. No live page or search service was queried.

| Severity | Confirmed finding | Source |
| --- | --- | --- |
| High | The pipeline never fetches citation destination pages. An allowlisted but nonexistent path receives a grounded answer and citation. It cannot establish that the cited page exists or contains the claimed text. | `src/lib/mentor/research/provider.ts:34`; `src/lib/mentor/research/orchestrator.ts:130`; `src/lib/mentor/research/answer.ts:38` |
| High | A fabricated financial claim in a mock result bearing an allowlisted regulator host is marked supported from that single snippet and repeated as grounded. Domain reputation is being used as evidence of a claim; source content and page origin are not independently verified. | `src/lib/mentor/research/verify.ts:87`; `src/lib/mentor/research/answer.ts:82` |
| High | Outdated 2020 material answers a 2026 “current” question as grounded. Its `outdated` status is converted to `grounded` by the answer builder, with only a warning in prose. | `src/lib/mentor/research/verify.ts:43`; `src/lib/mentor/research/answer.ts:82` |
| High | `resolveMentorAnswer` returns any grounded local answer before assessing whether the question asks for a current fact. `assessResearchNeed` also returns “not needed” immediately when `localGrounded` is true. A stale local passage can therefore suppress research. | `src/lib/mentor/research/resolve.ts:26`; `src/lib/mentor/research/need.ts:24` |
| Medium | The same provider's snippet supplies the claim, verification label and cited URL; the cross-check compares token overlap and negation, which can miss numerical contradictions. The conflicting-official fixture passed, but that does not establish general fact verification. | `src/lib/mentor/research/verify.ts:70` |
| Medium | Each run charges an estimated 1,200 research tokens regardless of provider usage, tool-call count or whether the search vendor bills tokens. Failed and cancelled calls also retain the estimate. The ledger records reserved units, not observed search costs. | `src/lib/mentor/research/orchestrator.ts:99`, `:168`, `:176` |
| Low | The research orchestrator and proposal store are only library seams; no app route or client component calls them. The production search provider is unavailable and `MENTOR_RESEARCH_ENABLED` defaults off. The tested behavior is not an end-user capability yet. | `src/lib/mentor/research/runtime.server.ts:25`; `src/lib/mentor/research/resolve.ts:17` |

Positive results: unknown public hosts and obvious prompt-injection snippets did not yield grounded answers. A provider exception returned a blocked answer, and a disabled research budget made no provider call. The official contradiction fixture was labeled contested. Proposals from a research run remained pending, and the corpus stayed empty without explicit review; unverified information did not automatically enter permanent knowledge in the tested flow. These checks do not satisfy the “all critical security tests” requirement because fabricated-claim, outdated-current, broken-citation and local-routing cases failed.

Budget cost: default research reservation is 1,200 tokens × weight 3 = **3,600 weighted units per started run**, with up to three provider calls but one fixed charge. Thirty-two such runs would reserve 115,200 weighted units if all were enabled and reached search; blocked requests cost zero. This is local ledger accounting only. Search vendor prices, request fees, billed tokens, real link-fetch traffic and actual operational cost are unknown. Mock runs made no external calls.

**Not ready for approval.** Require verified page fetch with redirect/URL checks, evidence text anchored to the fetched page, publication-date checks for current questions, claim-level corroboration (including numeric values), current-fact routing before local-answer short-circuiting, and measured provider accounting. Re-run the 32 labeled cases and all critical probes, then evaluate citation support on real, licensed, reachable sources before launch. No merge or deployment was performed.
