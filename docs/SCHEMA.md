# Data Schema — Miguel 365

## Local store (Phase 1)

Versioned JSON blob: `miguel365.v1`

```ts
{
  version: 1,
  profile: { id: string, displayName?: string, createdAt: string },
  dayProgress: Record<number, {
    day: number,
    status: "locked" | "available" | "in_progress" | "completed",
    completedTeachSteps: string[],
    practiceCompleted: boolean,
    quizScore: number | null,
    quizPassed: boolean,
    completedAt: string | null,
    updatedAt: string
  }>,
  learningJournal: Array<{ id, day, createdAt, understood, confused, helpedMost }>,
  productFeedback: Array<{ id, day, createdAt, understood, confused, helpedMost, productChange }>
}
```

Export/import preserves this shape for migration.

## Supabase (ready, not required for Phase 1)

Tables mirror the local model. See `supabase/migrations/001_initial.sql`.

- `profiles`
- `day_progress`
- `quiz_attempts`
- `learning_journal_entries`
- `product_feedback_entries`

RLS policies assume `auth.uid()` once Auth is enabled. Guest local mode does not call Supabase until `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set **and** sync is explicitly verified.
