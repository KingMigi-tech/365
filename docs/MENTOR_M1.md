# Mentor M1 — product integration and Cursor handoff

28 November 2026. Branch `feat/mentor-m1-product`, based on local `main` at `b03d8db`. Isolated worktree: `E:\365\.worktrees\mentor-m1`.

## Scope and approval evidence

The founder explicitly requested an integrated Mentor workspace at `/lab`, contextual floating assistance at `/learn/[day]`, and read-only fictional context at `/world`. They authorized local offline/mock implementation and testing. Their final instruction, **“when done lemme know and let cursor handle the pr and deployment”**, supersedes the earlier request for this agent to create a PR. Cursor handles the PR targeting `main` and any separately authorized deployment. No merge, push, PR, deployment, real inference, new retention, secret access, or infrastructure provisioning was performed here.

At the start, the original checkout was on `journey/ep01-character-animation-assets`. At final inspection it had independently moved to `main` at `93b71dd` (animation PR #8 merged), with other pending work including `teaching.server.ts`. This implementation did not make those changes. Its original tracked edits and unfinished untracked `/mentor`, `/api/mentor/ask`, and associated files were left untouched. They were inspected, not adopted as a second teaching system. In particular, the unfinished browser ask handler inspected at the start can invoke the local provider using process-level flags and counters without the CLI token/origin gates. Do not carry that path into production or combine it with M1 without a separate security review. This branch has neither `/mentor` nor `/api/mentor/ask`. Cursor must reconcile this branch's continuity entry with the updated main; the test evidence below applies to M1 on its recorded `b03d8db` baseline.

## Inspected behavior and implementation

The committed mentor foundation already ingests the seven full published Academy lessons, retrieves authored passages, performs deterministic quizzes/feedback, and projects Life state into a detached reconciled DTO. Existing teaching uses `tutor.ts`; M1 calls it through `offline-session.ts`, without duplicating curriculum, grading, reward logic, or persistence. The installed Next.js data-security and route-handler guides were read before implementation.

`MentorPanel` is shared by all three experiences. Market Lab has an expanded, collapsible workspace above the existing simulator. Its existing mobile action dock stays in the simulator's normal flow while Mentor is expanded, so it cannot cover the conversation; collapsing Mentor restores the dock's existing positioning. This is a presentation-only attribute/CSS change, with no market mechanics changed. Academy gets a floating launcher only for the published, unlocked lesson actually being displayed. Life has a floating-style pill in a reserved toolbar above the cinematic player, rather than a fixed button over dialogue or choices. Opening a native modal makes the background inert. Escape closes it and restores focus; an explicit Tab loop keeps focus in the panel, and Mentor key events cannot activate the player's window-level shortcuts. Mobile context is collapsible and the composer remains visible while messages scroll. No EpisodePlayer, animation, engine or curriculum source was changed.

The panel includes session messages, bounded questions, authored explanations, repeated follow-up actions, quizzes, hints, answer feedback, source/version links, loading, bounded conversation length, retry, clear, keyboard focus and mobile scrolling. After selecting a concept in Lab/Life, follow-ups stay on that lesson; clear the conversation to select another. Quizzes do not grant mastery, XP, completion or rewards. Missing coverage remains explicit. The original lessons are published/authored, not independently reviewed.

| Context | Data shown / used | Exclusions |
| --- | --- | --- |
| Academy | Current published lesson ID, title, version, objectives; server/source lookup uses the repository | Drafts and locked lesson UI; journals and progress writes |
| Lab | Revealed session and last revealed fictional close through `visibleScenario` | Future candles, shocks, orders, trade notes, journals, predictions and brokerage actions |
| Life | Existing `projectGameContext`; reconciled cash/savings, principal, one recorded bill, world day and current event | Raw saves, arbitrary flags, ledger memos, player identity, game commands or reward authority |

The context sidebar reflects the current local snapshot and is labelled separately from lesson evidence. It does not pretend the Academy contains an approved debt/cash-flow lesson when that material is absent. Game/Lab facts are not sent to the server. Corrupt/unreconciled Life context becomes unavailable without modifying the save.

Conversation state lives only in React memory. Closing a floating panel, navigating away, refreshing, or clearing removes its chat. Collapsing the Lab workspace retains chat while the page remains mounted. No new localStorage keys, cookies, transcript database, analytics or prompt logging were introduced.

## Honest service states

- **Offline:** published excerpts and authored quizzes; explicitly “No live AI inference.” Every message retains its own Offline label.
- **Unavailable:** an attempted live request failed or live services are unconfigured; the question can be retried offline. No generated response is fabricated.
- **Live:** only after a validated successful browser inference response. Automated tests mock this envelope and visibly identify the content as a test fixture. Shipped runtime cannot produce Live yet.

“Request live teaching” is an explicit attempt, sends only the bounded question and lesson ID to the same-origin server, and currently receives a 503. Quiz/follow-up action buttons always use the offline foundation. No transcript or fictional snapshot crosses that route. Offline teaching does not depend on an API credential. Loading the website itself still requires its normal assets; this is not a new offline PWA/cache implementation.

## APInex and Cloudflare audit

`apinex.server.ts` is a server-only source-selection adapter with injected transport, a fixed HTTPS API host, no redirects/tools, bounded selection output and validated source IDs. It is not a browser teaching endpoint. `teaching.server.ts` has the separate `TeachingProvider` contract and APInex generative adapter (600 output tokens, bounded response, cancellation), plus the CLI handler. The CLI retains its production prohibition, local flag, operator token, browser-origin rejection, exact free-model gate, allowlist, attempt cap and interval. None of these files or gates were changed.

The existing APInex adapters validate schema/citations, which does not establish factual correctness, vendor trust, privacy guarantees or billing eligibility. The local process counters are not production rate limits. No vendor claims were revalidated through a live request in M1.

`wrangler.jsonc` provides static assets and `WORKER_SELF_REFERENCE`; it has no Mentor authentication, durable quota or budget bindings. `open-next.config.ts` uses the default adapter and Next config initializes OpenNext for development. The installed OpenNext `getCloudflareContext({ async: true })` API supplies request-time `env` bindings. Production secrets must be obtained there; `process.env.APINEX_API_KEY` is not assumed to contain a Worker secret. No `.env.local` or secret value was inspected, copied, printed or modified. The isolated build had no `.env.local`.

## Browser-to-server production design and executable boundary

New `POST /api/mentor/inference` uses `browser.server.ts` and `runtime.server.ts`; it does not call the CLI handler. Its default resolver always returns no runtime. A missing/false `MENTOR_BROWSER_ENABLED` binding disables the route, and setting it true alone still cannot activate it. This deliberate fail-closed stub is **not a completed production inference service**.

The injectable handler is exercised with mocks and implements:

1. Feature gate and configured exact-origin/Fetch Metadata checks. No CORS grants.
2. Server-side authentication and per-lesson authorization callbacks; no caller-supplied identity or entitlement.
3. Streaming 4 KiB/3-second request bound, JSON and strict schema validation; only question (800 characters) and lesson ID accepted.
4. Published server-owned lesson lookup and existing tutor scope/grounding plan. No client-supplied sources or system prompts.
5. Mandatory atomic durable-quota interface before provider dispatch, with server subject and unique request ID. It reserves 16,000 input / 600 output tokens at worst-case approved pricing. There is no in-memory production substitute.
6. One provider attempt, 15-second inference deadline with cancellation, strict response/source validation and a mandatory output-review hook. Failure retains its reservation; there is no retry cascade or external fallback.
7. Sanitized unavailable/errors, no-store responses and plain-text React rendering with server-authored local citation links. No provider errors, secrets, prompts, or usage internals are returned to the client.

Real implementations of authentication, authorization, durable quotas, output safety review and provider composition are absent. Mocks demonstrate control flow, not distributed consistency, security certification, pedagogical accuracy or production readiness.

## Exact activation work still required

1. Founder approves the exact vendor/model, data categories, privacy/minor-facing requirements and a hard financial budget after reviewing vendor identity, retention, security and pricing. Separately approve a synthetic real-inference test. Do not infer free service from a model ID.
2. Add a verified server session implementation (signature, issuer, audience, expiry and revocation as applicable). Derive subject server-side. Use secure HttpOnly/SameSite cookies and exact configured public origins; recheck authorization in every inference request. No public token from the CLI.
3. Implement the authorization callback against account eligibility, allowed content versions and explicit rollout membership. Establish lesson review records by content digest; publication alone is not educator approval.
4. Provision a dedicated quota Durable Object or equivalent transactional service after infrastructure approval. Serialize per-subject minute/day and **global** daily spend reservations atomically in one coordinator. Include concurrency/request ceilings, integer micro-USD costs, approved model pricing version, hard output bounds and expiry/reconciliation policy. Retain worst-case reservations on ambiguous failures/timeouts. Fail closed on unavailable storage. Use short-lived pseudonymous counters only under an approved operational retention policy; do not store prompts or saves.
5. Add declared Worker bindings and generated types for that service and the session verifier, a server-held APInex secret, exact model and pricing/budget config, and `MENTOR_BROWSER_ENABLED=false`. Retrieve via OpenNext request context. Keep secret values out of git, browser props, public env names, build logs and observability. Confirm preview and production environments separately.
6. Implement the production provider by reusing the reviewed `TeachingProvider` protocol adapter with server-only injected credentials and fixed transport. Enforce request/response bytes, output tokens and timeouts. Implement the mandatory output-review hook, including secret disclosure, unsupported claims and personal investment advice. Existing pattern filters and citation membership alone are insufficient. Do not import or relax the CLI handler.
7. Wire these complete services into `browserTeachingRuntime` behind the flag. Add integration tests for forged/expired sessions, authorization, origin/CSRF, concurrent requests across Worker instances, exhausted project budgets, quota outages, timeout/unknown billing, cancellation, hostile output and safe fallback. Test the OpenNext Worker runtime with local bindings before a limited staging rollout.
8. With explicit real-call approval, run synthetic questions in staging, check billed usage and content quality, and document results. Review provider-side and platform access logs for prompt/context retention. Launch only after educator/privacy/security review and cost monitoring/kill-switch validation; leave the flag false otherwise.

No live secret, database, durable object, retention policy or account rollout was created by this task. Cursor must not deploy the unfinished browser ask files from the animation checkout as a shortcut.

## Extension points

`extensions.ts` defines optional consented-memory, knowledge-retriever and separately sourced search composition contracts. No extension is installed or read in M1. Memory defaults absent and must gain verified consent, inspection/export, correction, revocation/erasure and an approved retention policy before use. The existing `updates.server.ts` handles reviewed immutable revision planning; durable publication and review-by-digest remain future work. `web-evidence.ts` keeps `live_web` evidence distinct and reports search unavailable without a provider. No automatic retrieval, personalization, financial advice or raw transcript retention was added.

## Verification and review evidence

Local checks on 28 November 2026:

- Typecheck, ESLint, `git diff --check`, and production `next build` passed. Build produces 48 pages including the disabled inference route. The normal build needs the existing Google Fonts downloads, so it was rerun with approved network access after the sandbox blocked those downloads. No model calls occur in builds.
- All 168 unit tests across 26 files passed. New tests cover current-lesson pinning, draft rejection, unrevealed-market exclusion, reconciled/frozen Life projections, no mutations, authored quiz feedback, strict browser requests, auth/authorization/origin gates, budget reservation before inference, quota failure, output rejection, conservative failure accounting and timeout cancellation.
- Final Mentor/Market Lab browser run: 18/18 passed on Desktop Chrome and Pixel 5. Covers offline teaching, follow-ups, quiz feedback, session-only storage, scoped sources, draft/locked UI, unavailable/retry, mocked Live/loading/plain-text rendering, active-dialogue hotkey isolation, focus trapping/restoration, visible mobile composer, launcher/choice separation and Lab dock placement.
- Additional existing regression cases: 24/24 passed across desktop/mobile Academy completion, accessibility smoke checks, save export/corrupt import, saved-life switching, all three Episode 01 branches, refresh/export, dialogue and motion review. An earlier broader run exposed selector and focus issues; these were corrected and the affected Mentor/Lab tests rerun. Passing tests are not a claim of a new manual review of every story branch.
- Built client assets contain no APInex endpoint, `APINEX_API_KEY`, `MENTOR_TEST_TOKEN` or provider system-prompt markers. Server-only boundaries also passed the production build. No actual secret values were searched or read.
- [Six UI screenshots and review notes](mentor-m1/REVIEW.md) cover Lab, Academy and Life on desktop/mobile. Final screenshots were visually inspected. Existing episode proof images regenerated by regression tests were restored byte-for-byte to this branch's HEAD; they are outside M1.

Wrangler's local server emitted its existing external log-directory EPERM warning in the sandbox; this did not prevent the server or tests. The first Playwright-managed server teardown stalled and was stopped; the final runs used an explicitly managed local server and exited successfully. No running preview is required for the handoff.

These are implementation checks, not founder visual/content approval or production deployment evidence. All work is uncommitted in the isolated worktree so Cursor can review, commit, push and create the requested PR targeting `main`. [Cursor handoff](mentor-m1/CURSOR_HANDOFF.md).
