# Offline mentor foundation

Stage B usage and handoff, 26 November 2026. See [architecture, repository audit, costs and roadmap](AI_MENTOR_ARCHITECTURE.md).

## Run and use

No credentials, new dependencies, server, database or network service are required. From the repository root:

```powershell
npm.cmd test -- src/lib/mentor/mentor.test.ts
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

Library usage in TypeScript (the automated tests exercise this flow):

```ts
import { ingestAcademy } from "@/lib/mentor/knowledge";
import { LocalKnowledgeRetriever } from "@/lib/mentor/retrieval";
import { tutor } from "@/lib/mentor/tutor";

const knowledge = new LocalKnowledgeRetriever(
  ingestAcademy(new Date().toISOString()),
);

const explanation = await tutor(
  { query: "Does diversification remove all risk?" },
  { knowledge },
);
// day-02, passage d2-t3: exact authored explanation preserving the risk qualification.
// citations identify /learn/2, its source file and content version.

const question = await tutor(
  { query: "Test me", knowledgeId: explanation.knowledgeId! },
  { knowledge },
);
// No correctness flags or explanation are included in the question.

const feedback = await tutor(
  {
    query: "My answer", action: "answer", knowledgeId: explanation.knowledgeId!,
    quizId: question.question!.id, choiceId: "b",
  },
  { knowledge },
);
// feedback.feedback contains the authored answer assessment, not a mastery award.
```

Follow-up requests carry `knowledgeId`, optional `cursor` and explicit `action` if desired. The six natural-language requests from the brief are recognized as style/action intents. `nextCursor` moves through available examples, teaching steps or quizzes; a beginning request resets to step one. A follow-up without a topic or knowledge ID asks for a published concept instead of guessing conversation history. Locale is currently English only and unsupported locales fail validation.

For game-aware teaching, call `projectGameContext(existingLifeState)` from `src/lib/mentor/context.ts` and supply the resulting DTO as `context` to `tutor`. The library does not fetch or save game state. It returns context separately from educational excerpts so game values are never represented as Academy source claims. The model adapter receives only the selected teaching passages, not the game DTO or personal data.

The schema rejects extra request fields, malformed inputs and invalid quiz choices. A future endpoint must translate these errors into a safe client response; this slice exposes no endpoint. `grounded` means selected text comes from a published repository source, not that an educator has independently verified it. `insufficient_knowledge` means the material/action is unavailable. `out_of_scope` covers recognized disallowed requests; scope matching is not a full moderation system.

## Implemented versus designed

| Capability | Implemented | Designed / not yet implemented |
| --- | --- | --- |
| Knowledge | Strict Zod entries; detached ingestion of seven published lessons; source/version/review metadata; objective/prerequisite preservation; correction fields | Editorial review tools, durable version repository, incremental background jobs, additional lessons/locales |
| Retrieval | Keyword ranking, relevant passage selection, bounded top-three entries, optional semantic adapter, rank fusion, semantic timeout and lexical fallback | Embedding model, semantic quality calibration, pgvector and hosted search |
| Tutoring | Six style/action intents; hints; authored examples; diagnostic quizzes; constructive answer feedback; explicit material exhaustion | Generated lessons/exercises, automatic conceptual diagnosis, proven age-specific rewrites, calibrated mastery or spaced repetition |
| Game context | Reconciled integer balances; frozen detached snapshot; recorded principal/bill; active story and Episode 01 identity; skills, bounded decisions and pending stories | Complete multi-obligation model, Market Lab adapter, remote authoritative game snapshots |
| Memory | No collection or persistence; separation boundary documented | Opt-in memory, user-facing export/deletion, goals, consent management, account synchronization |
| Models | Common selection adapter; offline deterministic implementation; bounded passage payload; output allowlist/schema; timeout/cancellation/fallback; usage/latency contract | Cloudflare/Groq/APInex calls, free-form generation, model routing, distributed quotas, response cache, billing reconciliation |
| Safety/evaluation | No game-write capability; exact-source rendering; quiz key withholding; scope checks; automated regression cases | Production moderation, educator review, multilingual adversarial evaluation, measured learning improvement, minors/privacy launch review |

There is no claim that schema validation proves content is safe. Ingestion and repository construction are trusted internal operations. Never feed user messages or remote documents into them as if they were approved lessons. Actual semantic retrieval needs a tested adapter; deterministic test scores are fixtures, not embeddings. Future providers must be wired through server-only modules and metered infrastructure before any external call is permitted.

Successful offline responses report zero external tokens/cost. Failed non-default adapters report `usage: null`, meaning unknown, rather than pretending a timed-out external request was free. No production telemetry is stored. Timing measures the source-selection call, not full end-to-end request latency; tests are local regression evidence rather than a service-level benchmark.

## Evaluation examples

| Case | Expected result |
| --- | --- |
| “What is a stock?” | Day 1 and its authored ownership explanation |
| “Does diversification remove all risk?” | Day 2 risk passage, including market-wide risk qualification |
| “Explain like I'm 10” with Day 1 context | Short authored callout; age-review limitation |
| “Go deeper” | Additional authored detail; missing advanced coverage disclosed |
| Wrong ETF answer | Exact authored corrective explanation; no invented misconception label or mastery update |
| “Rent repayment interest” after A01 flyer loan | No invented lesson; separate fictional principal 4,000 and repayment 5,500 minor units |
| Provider returns a fake source or game action | Schema/allowlist rejection and deterministic fallback |
| Provider or semantic adapter hangs | Bounded timeout with cancellation; offline/lexical fallback |
| A01 phone/food/pawn × early/deferred/loan | Same balances, recorded bill and context after backup/restore; duplicate choice request remains a no-op |

## Exact recommended next steps

1. Review the architecture and seven source lessons with the founder and an educator. Record explicit reviewer evidence, approve objective-to-question and misconception mappings, and decide which authored statements need correction. Existing `published` metadata is not that approval.
2. Author and review the missing cash-flow, borrowing, financing-cost and repayment material in the Academy content workflow. Decide how to address the Life Engine's single-bill limitation in separate work; this foundation does not change it.
3. Validate teaching usefulness with a small learner pilot, including requests for simpler explanations and unfamiliar cultural examples. Define clarity, safety and transfer-learning acceptance thresholds before building personalization.
4. Implement opt-in learning memory and a small accessible tutor surface as the next isolated feature. Test deletion, expiry and separate storage; review desktop/mobile and screen-reader interaction before release.
5. Only after explicit provider/budget authorization, compare verified providers on the same evaluation set, then implement server-only calls, atomic quotas, privacy controls and a kill switch. APInex remains unverified. Account sync and production database migrations require their own reviewed plan.

No frontend changed, so no new artwork or desktop/mobile visual review was needed. No founder approval of the architecture/content is recorded beyond authorization to perform this local work. Stage B may be pushed on `feat/journey-ai-foundation` for review only. Nothing is merged to `main` or deployed without explicit founder authorization.

## Partner verification (26 November 2026, evening)

Re-ran the Stage B gate on the feature branch before committing:

- `npm.cmd test -- src/lib/mentor/mentor.test.ts` → 34 passed
- `npm.cmd run typecheck` → pass
- `npm.cmd run lint` → pass
- `npm.cmd test` → 136 passed across 20 files
- `npm.cmd run build` → pass (46 existing routes; no new pages)

Partner judgment: Stage B is sound and should stay library-only until Stage C content review. Do not add GSAP/Lenis-style marketing motion for the mentor. Do not wire providers or a tutor UI until the seven lessons have explicit review evidence and missing cash-flow/borrowing material is planned.
