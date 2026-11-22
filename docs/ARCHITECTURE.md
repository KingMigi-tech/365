# Architecture — Miguel 365

## Overview

Miguel 365 is a Next.js App Router application with a data-driven curriculum engine. One lesson route serves all days. Domain services sit behind repository interfaces so persistence can move from localStorage to Supabase without rewriting UI.

```
src/
  app/                 # Routes: /, /learn/[day], /progress, /journal, /feedback
  components/          # UI primitives + lesson chrome
  curriculum/          # Day modules + registry (1–365)
  lib/
    progress/          # Unlock rules + progress repository
    journal/           # Learning + product feedback repositories
    quiz/              # Scoring helpers
    supabase/          # Client stub (optional env)
```

## Curriculum engine

- `DayLesson` type describes teach steps, guided practice, quiz, evidence prompt.
- `getDay(n)` returns full content for Days 1–7; placeholders for 8–365.
- Unlock: day N requires day N−1 completed (except day 1). Within a day, practice/quiz unlock after teach steps are marked complete.

## Persistence

| Layer | Phase 1 | Later |
|---|---|---|
| Progress | `localStorage` adapter | Supabase `day_progress` |
| Journals | Separate local keys | `learning_journal_entries` / `product_feedback_entries` |
| Auth | Guest local profile id | Supabase Auth |

See `docs/SCHEMA.md` and `supabase/migrations/`.

## Testing

Vitest unit tests cover unlock logic, quiz scoring, progress transitions, and journal key separation. Run `npm test`.
