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
