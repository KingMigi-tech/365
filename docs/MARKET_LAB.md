# Miguel Market Lab — implemented vs planned

## Implemented (this slice)
- Deterministic seeded market engine (`src/lib/market-lab/engine.ts`) with regimes, news, OHLC-from-path
- Visible-only scenario API (no future candles/news/regimes to UI helpers)
- Wait decision + reveal-next-session + learning feedback
- Virtual long-only orders (market/limit), next-session fills, fees, no short, integer cents
- Skill vector + non-P&L coaching hints
- `/lab` Explorer UI: chart, news card, literacy check, portfolio, gated order ticket & candle builder
- Persistence: `miguel365.marketlab.v1`
- Vitest engine tests + Playwright Explorer flow

## Planned (not claimed done)
- Full Level 2–5 detective / risk-lab / scenario-replay UX
- Server-authoritative seeds + Supabase RLS
- Licensed historical data mode
- Multi-asset correlation / real LOB
- Opt-in AI coach
- Cloudflare re-deploy verification of this revision

## Next five tasks
1. Redeploy Cloudflare Workers and browser-verify `/lab` persistence on production.
2. Level 2 Market Detective UX (trend vs news, multi-timeframe from one path).
3. Harden gated OrderTicket E2E (Day 6+ unlock → preview → next-session fill).
4. Scenario journal export + reversible reset backup UX.
5. WCAG 2.2 AA pass on Market Lab chart focus/keyboard paths.

## Safety invariants
- Student decisions do not rewrite the seeded price path
- No look-ahead fills on the entry session
- No real money, leverage, or brokerage integration
