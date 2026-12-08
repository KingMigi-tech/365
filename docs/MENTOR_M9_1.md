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
