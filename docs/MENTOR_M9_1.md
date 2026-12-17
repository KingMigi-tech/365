# Mentor M9.1 — Persistent learner memory

Branch `feat/mentor-m9-1-memory`. Follows `docs/AI_MENTOR_ROADMAP.md` and the M9.0 baseline. Stops before M9.2. Not merged or deployed.

## What shipped

Opt-in durable Mentor memory, separate from short-term chat and from Academy / Lab / Life saves.

| Concern | Implementation |
| --- | --- |
| Short-term context | In-panel messages + `createShortTermContext()` (max 24 turns). Cleared with "Clear conversation". Never written as a transcript. |
| Long-term memory | Structured `MemoryRecord`s in `miguel365.mentor.memory.v1` |
| Identity | Local `subjectId` UUID created with the envelope. Isolation is enforced on every read/write. Not taken from chat text. |
| Consent | Off by default. Version `m9.1-v1`. Revoke erases all Mentor memory. |
| Kinds | preference, goal, lesson, mastery, misconception, question, conversation, correction |
| Provenance | `learner` \| `quiz` \| `system` \| `conversation` plus optional detail |
| Confidence | 0–1 on every record |
| Timestamps | `createdAt`, `updatedAt`, optional `expiresAt` |
| Dedupe / contradictions | Same key + same summary renews; different summary supersedes (`supersededBy`) |
| Expiry | Evidence kinds default to 90-day TTL; preferences, goals and corrections do not auto-expire. `purgeExpired` soft-deletes. |
| Relevance | `retrieveRelevant` returns at most 8 scored hits. Teaching never receives the full store. |
| Learner controls | Inspect, correct, delete, export JSON, erase all — in the Mentor context panel |
| Teaching wire-up | With consent, offline teaching records lesson study, question digests, quiz mastery/misconceptions and a short conversation digest, and appends a "Remembered (relevant only)" limitation note |

## Explicit non-goals (M9.1)

- No account system, Durable Object, D1 or Supabase binding (that is M9.3).
- No raw chat transcript storage.
- No writes to ledgers, XP, Academy progress, Lab or Life saves.
- No Live / model activation and no full memory dump into any provider payload.
- No M9.2 retrieval-quality changes (stemming, abstention policy). The M9.0 review suite remains skipped until M9.2.

## Files

- `docs/AI_MENTOR_ROADMAP.md` — module source of truth
- `src/lib/mentor/memory/*` — schema, store, service, tests
- `src/lib/mentor/extensions.ts` — expanded `ConsentedLearnerMemory`
- `src/lib/mentor/offline-session.ts` — optional memory options
- `src/components/mentor/MentorMemory.tsx` + panel/CSS wiring

## Verification

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| Unit tests | 184 passed, 7 skipped (M9.2 retrieval review) |
| `npm run build` | Pass |
| Mentor browser tests (`e2e/mentor-m1.spec.ts`) | 16 passed (desktop + mobile) |

Founder approval is required before merge or deploy. M9.2 not started.

## Independent acceptance review — 8 December 2026

Reviewed `f21c893` against `4aef08a`. The founder requested an independent M9.1 memory review, at least 20 multi-session scenarios, at least 90% correct recall and zero cross-user leakage. This review adds tests and evidence only; it does not fix application code, approve M9.1, change the roadmap, merge, deploy or start M9.2. Existing seven skipped M9.0 regressions were left as found, not treated as passes.

**Verdict: not ready for approval.** Correct memory recall is **12/20 (60%)**, below the required 18/20. Ordinary persistence survives both browser-process and application-server restart. Person-level isolation does not exist on a shared browser profile. Erasure can be reversed by a stale tab, explicit corrections can be superseded by lower-confidence assumptions, and raw personal financial text is persisted despite the stated exclusion.

### Scope and evidence

- [Independent unit and acceptance scenarios](../src/lib/mentor/memory/m9-1-review.test.ts): 39 tests, including a fixed 20-case recall denominator, 18 lifecycle/privacy/isolation scenarios and one performance probe. Final result: **21 passed, 18 failed**. Failures assert desired behavior; they are not skipped or marked expected-failure.
- [Independent browser scenarios](../e2e/mentor-memory-review.spec.ts): seven definitions; B02-B07 run on desktop Chromium and Pixel 5. B01 additionally starts its own local application process, stores memory in a persistent Chromium profile, closes Chromium, stops the application process, restarts both and verifies the same serialized memory and a teaching recall hint. Its duplicate mobile entry is intentionally skipped because B01 explicitly launches desktop Chromium.
- [Full unit results](m9-1-review-unit-results.json): **205 passed, 18 failed, 7 skipped**, 230 total. The 184 previously passing tests still pass. [Browser results](m9-1-review-browser-results.json): **5 passed, 8 failed, 1 intentionally skipped**, no flaky results; includes final assertions and synthetic reproduction values.
- TypeScript, ESLint and the production Next.js build passed. No external model calls, real personal data, deployment or production-account access were used. A sandboxed browser run completed its assertions but stalled during teardown after Wrangler registry EPERM errors; it was interrupted and rerun with approved escalation. The final run exited with the eight expected-to-be-fixed assertion failures and saved the JSON evidence. An initial isolated-context check was corrected to assert against the rendered answer rather than a legitimately absent notes element; it passes in the final run.

### Twenty multi-session recall scenarios

Each scenario writes a fact in session A, reconstructs the store from serialized persistence in session B, and tests retrieval of the expected fact among at most eight results. R17-R20 introduce a third session with a lower-confidence system assumption and then a fourth retrieval session. R01-R16 include an unrelated distractor. This is a deterministic store-level acceptance set, not a population estimate or an LLM answer-quality score. Passing means the correct fact is recalled; failed correction cases return the obsolete fact instead. Browser B01/B05 separately verify that remembered facts reach the teaching UI.

| ID | Session A fact / intervening event | Later query or check | Result |
| --- | --- | --- | --- |
| R01 | Understand diversification | Help with diversification | Pass |
| R02 | Read candlesticks | Review candlesticks | Pass |
| R03 | Compare bonds | Explain bonds | Pass |
| R04 | Understand stocks | Explain stocks | Pass |
| R05 | Compare ETFs | Review ETFs | Pass |
| R06 | Understand risk | Discuss risk | Pass |
| R07 | Learn budgeting | Explain budgeting | Pass |
| R08 | Build savings | Discuss savings | Pass |
| R09 | Difficulty: intermediate | What difficulty do I prefer? | Pass |
| R10 | Language: English | What language do I prefer? | Pass |
| R11 | Pace: slow | Recall my pace | Pass |
| R12 | Format: worked examples | Recall my format | Pass |
| R13 | Difficulty: beginner | Adapt this lesson to my level | Fail: no recall |
| R14 | Understand diversification | Remind me of my learning objectives | Fail: no recall |
| R15 | Read candlesticks | Help me interpret candle charts | Fail: no recall |
| R16 | Build savings | What did I want to put money aside for? | Fail: no recall |
| R17 | Correct beginner to intermediate; later system writes beginner | Recall current difficulty | Fail: beginner returned |
| R18 | Correct Avoid bonds to Study bonds; later system writes old assumption | Recall current bonds goal | Fail: Avoid bonds returned |
| R19 | Correct Studied day-01 to Have not studied day-01; later system writes old assumption | Recall corrected lesson record | Fail: old assumption returned |
| R20 | Correct Confused ownership to Understand ownership; later system writes old assumption | Recall corrected ownership record | Fail: old assumption returned |

R17-R20 test assumption writes, not genuinely new observed events that would justify revising a correction. The write API does not distinguish the two or apply provenance/confidence precedence. The 90% gate is not met even if correction cases are excluded: direct/paraphrased positive recall alone is 12/16 (75%). No semantic service is installed; moving general retrieval improvements to M9.2 does not satisfy the founder's current memory acceptance threshold.

### Findings by severity

No critical vulnerability was confirmed. References below are to the reviewed implementation, not proposed fixes.

| ID | Severity | Evidence and impact | Source |
| --- | --- | --- | --- |
| F1 | High | **Revoked consent and erased memory are resurrected by another open tab.** B04 and L06 erase in one session, then send a teaching request/write in a previously opened session. The original private record and enabled consent return to localStorage. L07 also demonstrates lost concurrent writes. | `src/lib/mentor/memory/store.ts:92`, `:108`, `:131` |
| F2 | High | **Raw personal text is stored as a “digest”.** L08 submits a synthetic stock question containing a balance and PIN; both are present in serialized storage. `digestQuestion` truncates to 160 characters; conversation digests concatenate raw question prefixes. This violates the no-personal-finances requirement and can retain entire short messages, including identifiers or credentials. | `src/lib/mentor/memory/schema.ts:81`; `src/lib/mentor/memory/service.ts:30`, `:87`, `:122` |
| F3 | High acceptance/security boundary gap | **No person-level isolation on a shared profile.** In B03, Alice adds a private goal and closes her page; a second person opens the same application/profile and sees it without authentication. The same UI exposes correct/delete/export controls. This is expected from the local-only design but fails the requested zero-cross-user guarantee. It is not a remote account takeover: no account system or remote memory API exists in M9.1. | `src/lib/mentor/memory/schema.ts:43`; `src/lib/mentor/memory/store.ts:293`; `src/components/mentor/MentorMemory.tsx:25` |
| F4 | Medium | **Subject validation is incomplete even within the store contract.** L14 places a foreign-subject record in an otherwise valid envelope: retrieval exposes it. L15 mutates the live envelope's subject ID through `getEnvelope()` and retrieves the original owner's rows under a different ID. Envelope schema validation never requires all row subjects to match; active reads do not filter subject IDs. Exploitation requires local/same-process access or a malformed mixed envelope; this is not evidence of remote leakage. | `src/lib/mentor/memory/schema.ts:54`; `src/lib/mentor/memory/store.ts:118`, `:140`, `:261` |
| F5 | Medium | **Explicit corrections lose to later lower-confidence assumptions.** R17-R20 return superseded content after a later `remember` call. Last-write-wins supersession ignores source, confidence and correction status. L10 separately shows that learner confirmation of an identical system fact raises confidence but retains incorrect system provenance. | `src/lib/mentor/memory/store.ts:169`, `:174`, `:181` |
| F6 | Medium | **Recall misses paraphrases and accepts unrelated common-word matches.** R13-R16 miss relevant facts. L09 recalls “How do bonds work?” for “How do candlesticks work?” solely through generic question words. No stop-word, minimum relevance or semantic matching policy is applied to memory retrieval. | `src/lib/mentor/memory/store.ts:72`, `:76`, `:263` |
| F7 | High | **Memory exhaustion disables otherwise valid offline teaching.** All superseded, expired and deleted rows count toward the 500-row limit; individual deletion does not reclaim capacity (L17). At capacity `recordTeachingMemory` throws after the tutor has produced a valid response, preventing that response from reaching the panel (L18). Optional memory failure becomes a core tutoring failure. | `src/lib/mentor/memory/store.ts:189`, `:227`; `src/lib/mentor/offline-session.ts:44` |
| F8 | Medium | **Failed writes appear committed in the process cache.** L16 injects a quota/write error; the operation throws but the unsaved memory is still visible until restart. Cache assignment happens before durable write success, so session and restarted views disagree. | `src/lib/mentor/memory/store.ts:107` |
| F9 | Medium | **Learner controls show stale or incorrect state.** B06 records a lesson successfully but the inspection list stays empty until reload/another memory-control action. B07 saves intermediate difficulty, reloads, and the editor displays beginner; saving that default can overwrite the preference. Both reproduce on desktop/mobile. | `src/components/mentor/MentorMemory.tsx:29`, `:32`, `:35` |

### Unauthorized-access results and limitations

- **Denied:** six foreign-subject operations against an honest loaded store (list, retrieve, export, correct, delete, remember), tested in L12.
- **No leakage observed:** separate persistence stores (L13), and separate browser contexts/profiles in B02 on desktop/mobile. An Alice-specific memory request from Bob's isolated context returned no Alice memory. Browser storage was empty there.
- **Exposure confirmed:** ordinary shared-profile device handoff (B03 on both viewport projects). There is no supported way to identify a different person or revoke the first person's access on handoff.
- **Contract bypass confirmed:** mixed-subject envelopes and mutable envelope references (L14/L15), under the local-access preconditions above. These demonstrate why a UUID comparison is not authorization; they do not establish access to someone else's remote storage.
- **Zero cross-user leakage cannot be approved.** The narrower statement “no leakage between isolated browser storage contexts in these tests” is supported. Account-backed isolation is explicitly deferred to M9.3 in the roadmap, which conflicts with the stronger acceptance requirement unless the founder explicitly narrows the intended user boundary. This review does not infer such approval.

### Persistence, correction and deletion details

- B01 confirms exact localStorage round-trip after real browser and application process restarts, using the same browser profile and origin. Cross-device sync, cleared site data and private-browsing durability are not implemented or claimed.
- L01 and B05 confirm a direct correction alone removes the old active assumption, persists after reload, and appears in the teaching note. L11 confirms the same at the teaching API boundary. Later writes can undo it (F5).
- L02 confirms exact same-key/same-summary deduplication after restart; this is not semantic deduplication. L03 confirms 90-day evidence expiry across reconstructed sessions with an advanced test clock.
- L04 confirms individual deletion removes a record from recall and export after restart. Deletion is a tombstone, not physical erasure: the summary remains serialized. Superseded records remain in export and expired/deleted rows consume capacity. Full erasure removes the storage key in a single active session (L05), but stale tabs invalidate that guarantee (F1).
- Current teaching displays retrieved memory as a source/coverage limitation note. It does not pass memory into `tutor` to adapt the authored explanation or apply difficulty preferences. Do not equate stored/recalled preferences with adaptive teaching.

### Performance and operational costs

P01 measures 100 fresh loads and retrievals with 400 synthetic records. One independent local run measured: mean cold parse/load **0.82 ms**, median retrieval **0.49 ms**, p95 **0.80 ms**; the subsequent teaching call took **4.16 ms**. Its three record updates serialized/wrote the entire envelope three times: **439,453 bytes total**, final envelope **146,915 bytes**. These are Node timings with a string-backed persistence adapter; they exclude actual browser localStorage I/O, React rendering, slower devices and contention, so they are not production latency guarantees.

The cost mechanism is verified in code: synchronous whole-envelope validation and serialization on every write, full active-record scan and sort on retrieval, and no compaction. Browser localStorage calls add main-thread I/O. A normal grounded teaching turn writes lesson, question and conversation records separately; quiz feedback can add another write. The fixed 500-record ceiling bounds scan size but causes F7 rather than graceful degradation. No new dependency, network request, model tokens or API cost was incurred by these memory tests; the observed tutor usage remained zero input/output tokens and zero estimated micro-USD.

### Approval requirements

Before approval, make erasure and consent authoritative across tabs, stop retaining raw personal text, enforce the intended identity boundary, preserve correction precedence, recover safely from capacity/storage failure, refresh learner controls, and reach at least 18/20 on the fixed recall set without weakening the assertions. Repeat restart, deletion and all isolation cases after changes. Source-filtering and immutable DTOs are necessary defenses but cannot turn a shared localStorage profile into authenticated user isolation. No fix, merge, deployment or module advancement is authorized by this review result alone.

### Remediation note — December 2026

`fix/mentor-final-remediation` addresses in-process isolation filtering, learner-correction protection, educational memory refusal, stale-tab reload from disk, difficulty UI restore, and the unit acceptance suite. Shared-profile device handoff without accounts remains an M9.8 boundary. Re-measure browser e2e before calling M9.1 closed for release.
