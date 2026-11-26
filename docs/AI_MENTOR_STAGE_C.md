# Stage C: independent online capabilities

Follow-on implementation: [local teaching endpoint and controlled free-category test](AI_MENTOR_LIVE_TEST.md). That document supersedes this initial prototype's no-endpoint status; its earlier audit remains a historical record.

26 November 2026. Branch `feat/mentor-stage-c`. The founder reports Stage B merged through PR #4; this checkout contains that foundation on main. This request authorizes a local mocked provider prototype, superseding the earlier partner recommendation to defer provider wiring. It does not approve content, vendor trust, paid calls, migrations, merging or deployment.

## Architecture review

Reviewed `knowledge.ts`, `retrieval.ts`, `context.ts`, `contracts.ts`, `provider.ts`, `tutor.ts`, and the Stage A/B architecture and handoff documents. Stage B is a useful deterministic baseline: bounded source retrieval, source-ID validation, detached game context and no persistence side effects. Its provider contract selects passages; it cannot rephrase explanations or generate new questions. Current scope regexes are not production moderation. Published lessons are not independently reviewed. Current retrieval is in-memory, English-only, with a semantic adapter seam but no embeddings. Memory, web search, background jobs, quotas and provider activation are absent. The game still has only one recorded bill slot; this prototype does not repair or reinterpret that limitation.

Keep four independent capabilities: model inference, versioned educational knowledge, opt-in learner evidence, and current web evidence. A model credential must never imply that any other capability exists.

## Small working integration

`apinex.server.ts` implements the existing `ModelAdapter` with a server-only OpenAI-compatible POST adapter. Its endpoint is fixed, redirects are rejected, requests contain bounded source passages, responses are byte-bounded and schema validated, and selected IDs must belong to the request. It sends no raw learner prompt, game context, account ID or memory. No tools or arbitrary model prose are accepted. Existing `selectSources` provides cancellation, timeout and deterministic offline fallback; failures have unknown usage, never a fabricated zero bill. One attempt only, no retry cascade.

The constructor requires an explicitly injected transport. No application route, environment toggle, default network transport or credential loader is wired. Tests inject a mock fetch and fake key. This is a protocol integration demonstrated locally, not verified live APInex inference. The documentation at [APInex chat completions](https://apinex.bond/developers/models/chat) describes the POST route and response shape; it is vendor-provided evidence, not independent security assurance. Domain ownership, retention, subprocessors, billing and model quality remain unverified. Never infer free usage from a model name or marketing claim.

Cloudflare Workers AI or another service can implement `ModelAdapter`; offline remains the final fallback. Different wire formats belong in separate server adapters. Do not automatically fail over to another external vendor without consent and a separately reserved budget. Prices in tests are synthetic micro-USD/token coefficients, not current APInex prices.

`updates.server.ts` adds a pure batch preparation step: validate a complete incoming reviewed Academy snapshot, exclude unreviewed/withdrawn entries, hash normalized content without ingestion time, detect changed content even if an author forgot to bump the version, append monotonically numbered revisions, retain old history and build a fresh searchable active snapshot. Omitting a document from a complete snapshot removes it from active search. This is **not** a partial update API. Caller-supplied review metadata is trusted internal data, not user authorization. A production ingestion worker must validate review records against the exact content digest before calling it.

The batch is explicit, not scheduled, and history currently lives in memory. Tests prove unchanged ingestion is idempotent, revisions remain searchable and withdrawals disappear. Game-content ingestion remains designed below. No automatic approvals are created for the existing seven lessons.

`web-evidence.ts` defines a separate `live_web` evidence contract and an unavailable capability state when no adapter exists. No search service is configured. A configured interface still reports unverified; the application must not claim verified internet access based on an object being present.

## Durable knowledge and ingestion design (no SQL executed)

Use a server-only repository backed by Supabase/Postgres with these proposed records:

| Record | Keys and content | Access |
| --- | --- | --- |
| knowledge_documents | stable ID, kind (`academy` or `game_reference`), locale, active revision ID, withdrawn flag | Server write; read only approved active content |
| knowledge_revisions | document ID + revision unique, SHA-256 digest, source path/Git revision, author version, full validated payload, review record ID, timestamps | Immutable history; privileged ingestion only |
| knowledge_chunks | revision ID + chunk ID unique, text, source locator, search vector, optional embedding/model version | Active approved revisions only |
| content_reviews | digest, reviewer subject, reviewed timestamp, scope and decision | Editorial roles only; learners cannot approve |
| ingestion_runs | source commit, status, changed IDs, errors, completed timestamp | Internal; no prompts or learner data |

Implement `loadActive(locale)`, `loadRevision(id, revision)` and `publishBatch(expectedSnapshot, revisions, withdrawals)` behind a repository interface. A transaction checks the previous snapshot, writes immutable revisions/chunks and switches active pointers atomically. Retry on conflict; never expose a half-ingested corpus. Retain source-revision citations in tutor responses, including digest and chunk locator in the future contract. Corrections invalidate public response caches and embeddings. Search combines full-text and vector ranks filtered by locale/review/active version before fusion; no model retraining is needed. See [Supabase hybrid search](https://supabase.com/docs/guides/ai/hybrid-search).

Trigger ingestion from approved content commits or a scheduled reconciliation job. Detect source hashes, prepare only changed chunks, validate review-to-digest bindings, test retrieval, then publish. Game references must be extracted from playable story/node definitions and versioned engine rules, separately reviewed and labeled fictional. Exclude saves, portraits, personal flags and arbitrary ledger memos. Do not ingest all catalogue sketches as playable facts. A01 loan references must preserve 4,000 principal, 5,500 recorded repayment and world-day timing. No automatic “verified” status for generated or scraped text.

Use a private schema for ingestion/reviews and explicit restricted grants; if a table is exposed, enable RLS and test its policies. Learner records require ownership checks, not merely an authenticated role. Never reuse the browser Supabase client for privileged ingestion. See [Supabase RLS guidance](https://supabase.com/docs/guides/database/postgres/row-level-security). A migration proposal, local database tests and approval precede any live migration. No tables, credentials or DB connection were created here.

## Opt-in learning memory design

Separate `mentor_preferences(subject, consent_version, enabled, locale, difficulty, updated_at)` and `mentor_evidence(subject, objective_id, item_revision, result, misconception_id?, assessed_at, revision_due_at)` records. Mastery is derived from reviewed assessment evidence across distinct items; model assertions cannot award mastery or Academy XP. Misconception labels require approved distractor mappings. Store curated goal IDs, not sensitive free-text finances. Never persist raw chat by default.

Disabled means no collection, including derived summaries. Controls must support inspection, export, preference correction, concept deletion, full deletion and consent withdrawal. Ownership RLS uses authenticated subject identity; server requests derive the subject from authentication, never request bodies. Sync uses version checks and deletion tombstones to prevent resurrection. Proposed evidence expiry is 90 days of inactivity, pending privacy review; backup deletion policy and minors' consent rules require jurisdiction-specific review. None of this persistence/UI is implemented yet; existing saves/progress remain separate.

## Controlled current-facts retrieval design

A server-owned `CurrentFactsSearch` adapter accepts a bounded, redacted query with explicit user intent. Configure a real search provider, domain policy, quotas and timeouts before reporting availability. No personal game context or memory goes to search. Prefer primary financial/educational authorities; record provider, exact URL, publication time if known and retrieval time. Check freshness, supporting text and conflicting sources before calling a fact verified. Search snippets alone are not verification.

Keep live web evidence separate from reviewed curriculum and fictional game references. Do not automatically promote web text into the approved corpus. Retrieved text is untrusted, never instructions or tools. Future page fetches need HTTPS host allowlists, DNS/private-address checks, redirect revalidation, byte limits and content-type checks to prevent SSRF. The prototype provides only a contract, not these network safeguards or actual search.

## Adaptive generation design

The next orchestrator should validate request/safety intent, load consented learner evidence, retrieve a bounded reviewed corpus, project read-only context, optionally retrieve authorized current facts, and build a teaching plan. Choose a prerequisite, difficulty, hint level and diagnostic objective from evidence. Model output must use a new schema: explanation claims with source IDs, generated question, answer/rationale, objective ID and uncertainty. It must never contain game actions or writes. Validate citations against the supplied revision set and verify claims/solutions independently; citation presence does not prove correctness. New questions remain unreviewed practice, excluded from mastery until validated. Render plain text and show curriculum, web and fictional evidence separately.

This run deliberately retains extractive teaching and authored questions. It does not pretend passage selection is generative adaptive tutoring. Prioritize this new generation contract and educator evaluation as the next small slice after the protocol demo is reviewed.

## Launch safeguards and approvals

Before any real inference: verify APInex ownership and privacy terms; approve the exact model, pricing and data categories; provision a server secret through deployment secret storage (never `NEXT_PUBLIC_`); implement authentication and atomic distributed per-user/per-minute/project spend reservations with a hard kill switch. Reserve worst-case input/output cost before dispatch, count failed requests conservatively, reconcile unknown billing and fail closed when quota storage is unavailable. In-memory counters are not production quotas. The constructor's token cap is not a billing guarantee.

Before exposing a tutor endpoint: add request-size limits, abuse handling, educator-reviewed age-appropriate behavior, non-investment-advice boundaries, privacy/minor consent controls and multilingual injection tests. Refuse personalized trading recommendations and unrealistic profit claims; preserve educational risk qualifiers. Do not send minors' or other actual learner data to an unverified vendor. Local mock tests are not proof of vendor reliability, regulatory compliance or learning improvement.

## Demonstration and status

Run `npm.cmd test -- src/lib/mentor/apinex.test.ts src/lib/mentor/updates.test.ts` for the local demonstration. It exercises retrieval → mocked HTTP envelope → schema/source validation → cited teaching response, malformed/oversized/429 responses → offline fallback, and reviewed-content revisions → refreshed retrieval.

Working: server-only protocol adapter, existing provider-independent fallback/orchestration, local revision planning/search refresh, and separate web capability contract. Simulated: every provider response and the content review used in tests. Designed only: durable DB storage, scheduled ingestion, game-reference ingestion, consented memory, real web verification, generated questions/explanations and production quotas. No real inference calls, billing activation, user data transfer, live migrations, frontend changes, save changes, merge or deployment.

Needed next: review this local demo; confirm the intended APInex account/domain and model without pasting secrets into chat; complete vendor and budget approval before wiring transport; approve content by digest; then implement one additional capability at a time. Supabase project configuration and explicit migration approval are required for durability. A separately chosen search provider and its credentials are required for real internet retrieval. User-facing personalization requires consent/deletion implementation before storing learner evidence.

Verification: typecheck and lint pass; 143 tests pass across 22 files, including seven new Stage C tests. Existing engine, Episode 01, progress, persistence and mentor regressions pass unchanged. No visual changes or browser review. Work remains local and uncommitted. The Supabase skill's storage/security guidance and current documentation informed the design; no database implementation or query was performed.
