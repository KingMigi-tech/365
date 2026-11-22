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
- Bump Worker `NEXT_PUBLIC_APP_VERSION` env to `0.2.0-market-lab`

## Next five tasks
1. Level 2 Market Detective UX (trend vs news, multi-timeframe from one path).
2. Harden gated OrderTicket E2E (Day 6+ unlock → preview → next-session fill).
3. Scenario journal export + reversible reset backup UX.
4. WCAG 2.2 AA pass on Market Lab chart focus/keyboard paths.
5. Align Cloudflare env version string with package `0.2.0`.

## Safety invariants
- Student decisions do not rewrite the seeded price path
- No look-ahead fills on the entry session
- No real money, leverage, or brokerage integration
