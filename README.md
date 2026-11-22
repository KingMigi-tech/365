# Miguel 365

**Learn. Understand. Practise. Improve.**

Global beginner-first 365-day trading **education** platform (PWA).

Educational and simulated practice only. No real-money trading, leverage, or investment advice.

## Release status (verified)

| Item | Status |
|---|---|
| Local app | Working (`npm run dev`) |
| Cloudflare Workers | **Deployed** — https://miguel-365.miguel365.workers.dev |
| Last verified revision | `27f7f8b6-fb86-4ac3-861c-68c09a773eab` (2026-11-22, browser-checked) |
| Auth / multi-device sync | **Planned** (Supabase stub only) |
| Playwright E2E | Added in repo — run `npm run test:e2e` |

Do not treat guest `localStorage` as production account security.

## Quick start

```bash
npm install --legacy-peer-deps
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm test
npm run typecheck
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

## What works now (Days 1–7)

- Today dashboard with one clear next action
- Teach → guided practice (every sub-question gated) → quiz with **Review / Retry** → reflection
- Day 4 interactive fictional price chart practice
- Day 6 OHLC candle builder (lab) with invariant checks
- Guest progress in `miguel365.v1` with Zod-validated import
- Learning journal + optional product discovery (not forced)
- Journey map, Settings (timezone / start date / export)

## Docs

- `docs/SPRINT_OBSERVED_PROBLEMS_2026-11-22.md` — pre-implementation audit notes
- `docs/AUDIT_2026-11-22.md` / `docs/HANDOFF_2026-11-22.md`
- `MASTER_CURSOR_PROMPT.md` / `PRD.md` / `CURRICULUM.md` / `DISCOVERY_LOG.md`
