# Mentor final integration and remediation ? 16 December 2026

Status: **not approved for release or live activation**. Verification is in progress. This report supersedes the implementation-status claims in M9.7; historical audits remain evidence of their original revisions.

## Reconciliation and authorization

Fetched origin on 16 December 2026. The reviewed main commit is `3d2ef90`; M9.7 was `e23cd84`, one commit ahead and seven behind. Merge commit `9e6df63` integrates main into the M9.7 lineage on `fix/mentor-final-remediation`. Work is isolated at `.worktrees/mentor-remediation`; the founder's original checkout and audit edits are preserved.

Conflicts were limited to three historical screenshots and MentorPanel. Main's screenshots and optional lesson-ID live payload were retained alongside M9.7's UI feature gates. M2 authentication, origins, rollout authorization, quota binding checks, zero-price guard, bounded requests, output review and M9.5 source compression are retained.

The founder explicitly selected: **?Require verified account sign-in for persistent memory; keep guest memory session-only.?** This approves the identity boundary, not production activation, paid APIs, merging or deployment. Guest memory now lasts for the page session. The old anonymous localStorage envelope is erased on first Mentor use and is never imported into another learner session. Academy, Lab and Life saves are unaffected. Account-backed persistent storage and its sign-in flow are not operational in this branch.

## Implemented corrections

- Memory reads check current persistence before using cached records. Stale handles cannot restore erased consent; unrelated writes are no longer overwritten by an old in-process snapshot. Explicit learner corrections outrank inferred/system assumptions. Returned envelopes are copies, foreign-subject rows are excluded, deleted/superseded rows free capacity, and failed persistence does not report a successful commit.
- Automatic question and conversation memories contain topic metadata instead of raw questions. Explicit records reject credential-shaped text and personal financial amounts. This pattern filter is a secondary safeguard, not a complete sensitive-data classifier.
- Retrieval uses shared stemming, stop words and financial vocabulary aliases. Acceptance thresholds remain 90% for memory and 85% for RAG; no denominator or threshold has been reduced.
- Master-off and knowledge-off stop the service before retrieval or memory mutation. Web citations survive integration with an explicit `live_web` label.
- Search snippets require a matching destination-page body before they can support citations. Destination fetching remains an injected provider seam, tested with independent fixtures. Missing providers abstain. Outdated-only evidence no longer produces a grounded answer.
- Video findings validate timestamps, honor permitted modalities, preserve attribution on cached content, check the enablement gate before returning cache results, and exclude unverified advice from concept summaries.
- Token counts require nonnegative safe integers. Browser provider usage is forwarded to quota reconciliation when supported. Midnight reconciliation belongs to the reservation day. Cache metrics require a real, single-use receipt.

## Capability matrix

| Capability | State | Evidence and remaining requirement |
| --- | --- | --- |
| Academy/Lab/Life offline Mentor | Operational local implementation | Authored Days 1?7, read-only simulation context; browser verification pending |
| Memory recall and lifecycle engine | Fixture-tested | Separate persistence instances exercise recall and corrections; this is not an account-backed service |
| Guest memory | Operational, page-session-only | No anonymous persistent recall; refresh or closing the page ends guest memory |
| Verified-account persistent memory | Incomplete, unavailable | Requires verified account session integration, subject-scoped durable storage, transactional generations/tombstones, logout/revocation and browser restart acceptance |
| Local knowledge retrieval | Operational local implementation | Authored corpus, lifecycle filtering, bounded extraction; recall results below |
| Knowledge approvals | Partially remediated | Changed content/source metadata resets external approval; review-time content binding still under examination |
| Web research | Disabled, fixture-tested | Search and destination-fetch seams exist; real allowlisted fetch/search provider and server composition are absent |
| Video research | Disabled, fixture-tested | Separate worker not installed or provisioned; no real media processing demonstrated |
| M2 live teaching | Security-gated, fixture-tested | Authenticated/authorized composition retained; no provider called during this work |
| Process token budget | Local implementation with open gates | Not a distributed production quota; accounting failures must remain visible |
| Durable production quota | Incomplete binding contract | M2 requires a valid Durable Object binding in production; central atomic token reconciliation, persistence and restart/contention proof remain required |
| Resource dashboard | Operational local view | Process-local accounting, not an APInex billing receipt |
| Evaluation/feedback | Fixture-tested | No claim of blind production accuracy, durable feedback review trail or model retraining |

## Production requirements and gates

Keep all public and server live/research/video flags off. No secret was exposed or provisioned and no paid call was made.

**Durable quota:** implement and provision one authoritative transaction boundary for subject/global request, token and monetary limits. Persist reservation IDs, idempotency keys, reservation-day attribution and provider receipts. Unknown provider completion retains the conservative reservation. Prove two independent clients, worker restarts, duplicate reconciliation, provider overage and UTC rollover against the same durable state. Do not treat two unrelated local manager instances as a distributed quota.

**APInex:** before separately authorized activation, verify model identifiers, input/output pricing and weighted free allowance against the account's current catalogue/subscription. Bind server-only credentials, origins, signed sessions, rollout subjects and durable quota. Run an explicitly approved bounded canary and reconcile its actual provider receipt. Existing stated allocation is not provider-confirmed balance.

**Web provider:** implement bounded allowlisted HTTPS destination retrieval with redirect revalidation, private-network/SSRF protection, timeout, response-size and content-type limits. Search snippets alone must abstain. Add freshness and claim-level verification appropriate to current financial facts, provider usage metering and independent fetched-page tests. No browser provider wiring should be enabled before those checks.

**Video worker:** provision a separate authorized-content worker with permission records, checksum-bound assets, bounded download/transcription/frame extraction, duration checks and accurate modality disclosure. Connect its authenticated results to reviewed knowledge proposals. Do not ingest arbitrary learner YouTube links or imply real visual analysis from synthetic fixtures.

## Acceptance scorecard

Final command results and remaining blockers will be recorded here after verification. Unskipped acceptance failures remain failures; the real-provider synthetic suite remains gated because no live-call authorization was given.
