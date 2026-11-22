# Miguel 365

**Learn. Understand. Practise. Improve.**

Global beginner-first 365-day trading **education** platform (PWA). Phase 1 status: **Built locally** — not claimed deployed.

Educational and simulated practice only. No real-money trading, leverage, or investment advice.

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm test
npm run build
npm run lint
```

## What works now (Phase 1)

- Mission-control home dashboard
- Interactive Days **1–7** (teach → guided practice → quiz gates)
- 365-day curriculum registry (Days 8–365 marked draft/coming soon)
- Guest progress in `localStorage` (`miguel365.v1`) with export/import
- Legacy peek/import for `miguel365_beginner_v3`
- Learning journal + product discovery journal (separate)
- Journey map for Month 1
- Vitest unit tests for core gates

## Environment

Copy `.env.example` to `.env.local` if needed. Supabase vars are optional until you create a project and apply `supabase/migrations/001_initial.sql`.

## Docs

- `MASTER_CURSOR_PROMPT.md` / `PRODUCT_VISION.md` / `PRD.md`
- `CURRICULUM.md` / `ROADMAP.md` (also `docs/ROADMAP.md`)
- `DISCOVERY_LOG.md` / `BACKLOG.md` / `ARCHITECTURE.md` / `TESTING.md`

## Release honesty

Header shows release status + version. Do not treat this repo as production until auth, hosting, accessibility, and E2E checks are verified.
