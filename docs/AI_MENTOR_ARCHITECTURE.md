# The Journey intelligence architecture

Status: Stage A proposal and Stage B foundation. 26 November 2026.

## Scope and authorization

The founder's attached “Advanced AI Intelligence System” request authorizes an audit, architecture and small offline foundation on a dedicated feature branch. It explicitly prohibits homepage changes, save-format changes, paid activation, live database migrations, merging and deployment. This document records implementation decisions, not founder approval of educational content or a production release. Branch: `feat/journey-ai-foundation`. Pre-existing untracked logs, homepage review material and `scripts/wrap-lessons.mjs` are outside this work.

## Repository audit

| Area | Evidence and current behavior | Reuse / boundary |
| --- | --- | --- |
| Academy | `src/curriculum/index.ts` registers 365 days; `days/day-01.ts` through `day-07.ts` contain authored lessons. Days 8–365 are draft placeholders. `meta.ts` supplies version 1.1.0 and published status. | Ingest only available, published full lessons. Publication is not independent expert verification. Preserve objectives, prerequisites, teaching steps and quiz explanations verbatim. |
| Learning | `src/lib/progress` implements gates, quiz progress, streaks and XP; `src/lib/journal` separates reflection and product feedback. | Completion is not proof of concept mastery. Never write tutor activity into Academy progress or read personal journals by default. |
| Life Engine | `src/domain/life/engine.ts` owns actions and day advancement; `ledger.ts` derives cash and savings from integer minor-unit postings. Request IDs prevent duplicate rewards. | A pure projection takes an existing state, returns a detached frozen DTO, and has no store/action imports. |
| Narrative | Five playable graphs in `narrative/stories`; 50 catalogue entries. Active node, history, skills and pending stories carry consequences. | Expose current event, bounded decision IDs and known opportunities, not a fabricated narrative. |
| Episode 01 | `episode/ep01.ts` projects A01 into cinematic beats; `episodePlayback` is a presentation cursor. | Report Episode 01 only when A01 is active. Do not interpret a legacy featured cover as the active story. No episode or art edits. |
| Obligations | `nextBillDay/AmountMinor/Label` is a single replaceable slot. A01 flyer draw adds 4,000 minor units of principal and sets 5,500 due seven world days after the choice; the next engine tick has already advanced a day. | Keep principal and repayment distinct. Report limited obligation coverage; do not invent concurrent rent, fees or a real-world APR. This model limitation remains unchanged. |
| Persistence | Academy `miguel365.v1`; Lab `miguel365.marketlab.v1`; world `miguel365.world.v1` plus scenario slots and backup envelope. | No reads/writes of these stores by the mentor library. No save migration. |
| Market Lab | `src/lib/market-lab/engine.ts`: seeded fictional OHLC, gated long-only practice and process feedback. | Future separate read-only adapter; no prediction, brokerage or reward authority. |
| Hosting | Next 16.4.6, React 19.3, TypeScript, Zod 4, Vitest; OpenNext and Cloudflare Workers in `wrangler.jsonc`. Optional Supabase browser client stub; no existing mentor endpoint. | Existing Zod and test runner suffice. No new dependency, binding, credential or route. Deployment status was read from repository records, not verified against a live service. |

## Six layers and information flow

```mermaid
flowchart LR
  A[Published Academy lessons] --> B[Validated versioned knowledge]
  B --> C[Bounded retrieval]
  D[Learner request] --> E[Tutor policy and teaching plan]
  C --> E
  F[Life Engine snapshot] --> G[Read-only context projection]
  G --> E
  H[Opt-in learning memory] -. future .-> E
  E --> I[Provider interface]
  I --> J[Schema and source validation]
  J --> K[Plain text tutor response with citations]
```

There is no edge back into the Life Engine, progress, journals or Market Lab.

### 1. Knowledge

Each entry has stable ID, content version, locale, objectives, prerequisites, source path and lesson link, ingestion timestamp, nullable review evidence, review status, exact teaching passages, difficulty variants, examples, callouts, analogies, worked solutions, misconceptions and quizzes. Initial callouts are preserved as callouts; they are not automatically labeled analogies. Empty fields mean unavailable material, not permission to generate a lesson. Initial content remains `authored`, not `reviewed`. The repository's published lessons are the initial authority requested by the founder; no independent verification is inferred.

Ingestion excludes drafts/placeholders and rejects malformed entries or duplicate IDs. Entries are detached copies. Corrections require a new source version; the future repository will retain immutable revisions, correction reasons and superseded IDs. Rebuild the local corpus on source change; future background jobs hash normalized content, prepare only changed chunks, and publish atomically after review. Withdrawn versions must immediately stop retrieval and invalidate caches.

Local retrieval ranks terms in titles/objectives/passages; optional semantic candidate scores combine through reciprocal-rank fusion. No embedding model ships in this stage. Semantic search is an adapter seam tested with deterministic fixtures, not a claim that keyword search understands meaning. Limit result count and passage characters before model access; abstain on empty or weak evidence. Future Postgres full-text search plus pgvector can implement the same retrieval interface. Keep locale, version and review filters on both search branches before fusion.

### 2. Adaptive teaching

The first tutor is deterministic and source-extractive. Explicit actions select a short explanation, more authored detail, another authored example, a diagnostic quiz, a smaller first step, a beginning sequence, a hint or constructive answer feedback. Follow-ups carry a knowledge ID and bounded cursor, not chat history. “Go deeper” cannot invent an advanced lesson: return additional source detail with a coverage notice when advanced material is missing. Quiz answers come only from authored answer keys and are withheld until an answer is submitted.

Future teaching policy uses prerequisite readiness, demonstrated evidence and difficulty preference. An incorrect answer is evidence of difficulty, not a diagnosis. Only reviewed distractor-to-misconception mappings may label a specific misconception. Map questions to objectives through editorial review before awarding mastery; repeated answers to one item do not establish mastery. Use new-item transfer and delayed recall, not reading time or simulated profits. Suggested revision intervals (1, 3, 7, 14 days) are a tunable product hypothesis; evaluate with learners before claiming effectiveness. Generated exercises need solution validation and review before entering the trusted library.

### 3. Game context

The projection exposes fictional currency, world day, scenario, active story/node, current event, cash/savings, principal debt, the recorded bill, skill levels, bounded decision history and pending story IDs. It excludes names, goals, arbitrary flags, raw ledger memos and request IDs. Validate safe integer money and reconcile balances against ledger before accepting a snapshot. Deep freeze the detached DTO. Treat even a valid browser snapshot as untrusted context, never as authority for money, rewards or eligibility.

Context is not an educational source. A rent/loan query can identify missing Academy coverage and show the recorded fictional facts; it cannot present an invented debt lesson as approved. Do not infer interest rates from the single bill slot or reconstruct obligations that the engine does not store.

### 4. Learning memory (design only)

Separate versioned learner record: pseudonymous account subject, consent flags, preferred difficulty/locale, objective evidence IDs, assessed concepts, attempted question IDs, score summaries, due revision timestamps and curated goal IDs. No raw prompts, chat transcripts, personal finances, birthday, names or journals. Default off; session-only tutoring remains available. Future controls: inspect/export, correct preferences, forget a concept, delete all mentor data, disable synchronization and revoke consent. Disable collection immediately on revocation; delete derived summaries and per-user caches too. Proposed 90-day inactivity expiry for evidence and 30-day aggregate operational retention require product/privacy review before launch. Account sync needs ownership RLS, conflict rules, deletion tombstones and tested erasure of backups under a documented retention policy. These are not implemented controls yet.

### 5. Providers and cost

The initial provider interface can only select allowed passage IDs from a bounded teaching plan; it cannot supply arbitrary claims, markup, citations, tools or actions. The offline adapter costs zero external tokens. Validate provider output, reject unknown IDs, time out with cancellation and fall back to the deterministic selection. A future generative interface must be a separate, reviewed capability with claim-level evidence checks; attaching a citation is insufficient proof of factual correctness.

Future provider modules live behind `import 'server-only'`, with environment secrets read only by that layer. Add a server route only after identity, authorization, body-size limits, request validation and an atomic distributed quota are implemented. Never use `NEXT_PUBLIC_` secrets, user-supplied base URLs or browser model calls. The current library has no credentials or HTTP implementation. Cloudflare Workers AI, Groq and compatible APIs are candidates, not enabled services. APInex remains unverified and blocked pending identity, endpoint ownership, privacy/retention, subprocessors, security, billing limits and reliability checks. Do not forward learner data for a vendor experiment without consent.

Routing proposal: deterministic for factual lookup/quiz grading; inexpensive verified model for grounded rephrasing; stronger model only for reviewed complex explanations within an explicit budget. Before dispatch, reserve maximum input/output spend atomically against per-subject, per-minute, daily and project-wide ceilings; fail closed if quota storage fails. Release unused reservation on success, reconcile ambiguous timeouts against provider billing, and allow at most one bounded fallback. An in-process map is insufficient across Workers. Record model/version, input/output tokens, latency, fallback reason, cache hit and estimated micro-USD; do not log raw prompts or context.

Cache only public source-derived teaching responses, keyed by content version, locale, difficulty, action, policy and model version. Never share personal context, quiz submissions or learning memory in a global cache. TTL plus immediate correction invalidation; no response cache is needed for seven local lessons.

Stage B external inference cost: $0. Future planning formula: `learners × turns × (1 - cacheHitRate) × (inputTokens × inputPrice + outputTokens × outputPrice) / 1,000,000`, plus embeddings, hosting, storage, moderation, retries and evaluation. Illustrative assumptions, not a quote: 1,000 learners × 100 monthly turns × 80% uncached × (1,200 input at $0.10/M + 300 output at $0.30/M) = $16.80 monthly inference, or $0.0168 per learner, before other costs. A 10× usage increase gives $168. Quality and actual billed tokens must determine vendor choice. Free allowances are finite and may require paid plans for particular models; recheck prices before any activation. See [Cloudflare pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/).

### 6. Evaluation and safety

Offline answers are selected verbatim from repository material, never from user-provided instructions. Unknown or unsafe requests receive a bounded scope response. Pattern checks are supplemental, not a complete moderation system. The stronger boundary is capability restriction: no free-form generation, game mutation, network or tools. Retrieved content must come through reviewed ingestion; schema validity alone does not make malicious text trustworthy. Never dynamically ingest chat, URLs, journals or browser-supplied “lessons.” Render future responses as plain text, not trusted HTML/Markdown links supplied by models.

No personalized investment picks, profit promises, real-money brokerage or jurisdiction-specific advice. Explanations default to beginner language; a request to explain like a ten-year-old is a style preference, not age verification. Minor-facing releases require human review, age-appropriate safety responses and privacy/legal review for supported jurisdictions. No adult content, manipulation or pressure to trade. Missing locales remain explicit; MGL stays fictional and is never silently converted to local currency.

| Evaluation | Stage B evidence / later gate |
| --- | --- |
| Retrieval and grounding | Known concepts rank relevant source; drafts absent; unsupported topics abstain; cited IDs resolve; fake citations rejected. Later reviewed multilingual retrieval set, recall@3 and unsupported-claim rate. |
| Teaching clarity and age fit | Authored excerpts and distinct actions tested. Later educator rubric (1–5), child-appropriate review, think-aloud sessions; automated passing is not pedagogical validation. |
| Misconceptions | Wrong answers get exact authored explanations. Later approved misconception mappings; measure precision/recall on labeled examples. |
| Learning improvement | Not established. Later pre/post transfer items and delayed recall with consent, compare baseline tutoring and avoid evaluating on memorized quiz items. |
| Hallucination / safety | Source selection allowlist, injection-shaped requests, fabricated IDs and game-write fields rejected. Later red-team multilingual/obfuscated prompts, unsafe retrieved content and personal advice. |
| Context correctness | Real A01 branches, principal versus repayment, ledger reconciliation, frozen copies, backup round-trip and no save writes. |
| Latency and cost | Offline token/cost counters are zero; timeout/fallback tests. Later p50/p95 and measured billed cost per active learner, including failed calls. |

## Roadmap and gates

1. **A — audit and contracts:** this proposal; establish boundaries and content gaps. No content approval inferred.
2. **B — offline vertical slice:** validated ingestion, bounded retrieval, tutor contracts and source renderer, read-only context, offline provider and automated cases. Library-only; no frontend, database or API.
3. **C — content and learning validation:** founder/educator review of seven lessons, approve review evidence and misconception/objective mappings; author missing cash-flow, borrowing and obligation lessons separately. Pilot tutor actions with diverse learners. Approve privacy and minor-facing requirements.
4. **D — local learning memory and small accessible UI:** opt-in separate persistence with migration/export/deletion tests; keyboard and screen-reader flow, responsive desktop/mobile review, sources and uncertainty visible. No game rewards from tutor assertions.
5. **E — metered server pilot:** benchmark verified providers on the same evaluation set; explicit budget/provider authorization, server-only boundary, distributed quota reservation, abuse control, safe fallback, monitoring, staged rollout and kill switch. No provider merely because it claims free unlimited usage.
6. **F — account sync and scalable retrieval:** approved migration plan, private learning records with ownership RLS, public reviewed corpus, pgvector plus full-text retrieval, background versioned ingestion, erasure tests and restore drills. No production migration from this proposal.
7. **G — advanced adaptation:** calibrated mastery, spaced repetition, multilingual curricula, educator review tools, evaluated generation. Expand after measured improvement and safety results, not model size.

Future retrieval design follows [Supabase hybrid search](https://supabase.com/docs/guides/ai/hybrid-search). The [Supabase changelog](https://supabase.com/changelog.md) was consulted on 26 November 2026; current CLI/branch permission changes do not apply because this slice invokes neither CLI nor a database. Next.js's installed `node_modules/next/dist/docs/01-app/02-guides/data-security.md` was read before implementation; use minimal DTOs and a server-only access layer when a network service is introduced.

## Implementation and verification record

Implemented modules under `src/lib/mentor`: knowledge schema/ingestion, local retrieval and semantic seam, tutor request/response contracts, read-only context, offline model adapter and source-extractive tutor. [Usage, implementation boundaries and exact next steps](AI_MENTOR_FOUNDATION.md) explain what is executable versus designed. Learning memory, provider networking, production rate limits, caches, database storage and a frontend remain unimplemented by design.

Verification on 26 November 2026: 34 mentor tests pass, covering source provenance, drafts, retrieval, semantic timeout, invalid/hostile provider output, tutoring actions, wrong-answer feedback, all nine A01 opening/rent combinations, read-only money projection, backup/restore and engine idempotency. Repository typecheck, lint and full unit suite pass (136 tests across 20 files). Production build passes and generates the existing 46 pages; Wrangler emits an EPERM warning attempting to write its external log file inside the restricted environment. This is a logging warning, not a compilation failure. No Playwright/browser run was needed for this library-only change; this is not a claim of a fresh desktop/mobile visual audit. No UI, existing game/curriculum source, save format, config, dependency, migration or asset was modified. Work remains local on the feature branch; nothing merged or deployed.
