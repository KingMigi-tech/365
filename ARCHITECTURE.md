# ARCHITECTURE — Miguel 365

See also `docs/ARCHITECTURE.md`.

## Stack

- Next.js App Router + TypeScript
- Tailwind CSS v4 design tokens
- Zod-ready forms (Phase 1 journals use controlled forms; RHF can layer later)
- Supabase schema + client stub (guest local is default)
- Vitest unit tests

## Domain

- `src/curriculum` — registry + day modules
- `src/lib/progress` — unlock gates + local store
- `src/lib/journal` — dual journals
- `src/lib/quiz` — scoring
- `src/lib/supabase` — optional client

## Sitemap

`/` home · `/learn/[day]` lesson engine · `/progress` map + backup · `/journal` learning · `/feedback` discovery

## Tradeoffs

Local-first for Phase 1 speed vs eventual multi-device sync. Content in TypeScript modules now; MDX/CMS publishing planned for Phase 4 without rewriting the lesson engine contract.
