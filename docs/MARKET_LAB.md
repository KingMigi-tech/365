# Miguel Market Lab — implemented vs planned

## Implemented (this slice)
- Deterministic seeded market engine with regimes, news, OHLC-from-path
- Multi-TF weekly aggregation from the same path + structure tags (HH/HL/gap/inside)
- Trade plan (bias / invalidation / max risk %) + process scoring; Wait remains full credit
- Chart-first learning terminal (Lightweight Charts candles, volume, crosshair, zoom/pan), playhead scrubber, sticky Wait/Reveal, mobile coach sheet
- Chart V2: Simulated Live / Replay tape, Play·Pause·Speed, gated Next session (tape completion no longer auto-reveals)
- News-vs-price reaction prompt after reveal
- Virtual long-only orders (gated), skill coaching (not P&L)
- Persistence `miguel365.marketlab.v1` · Vitest + Playwright

## Planned (not claimed done)
- Full Level 3–5 detective polish / risk-lab / scenario-replay campaigns
- Server-authoritative seeds + Supabase RLS
- Licensed historical data mode
- Multi-asset correlation / real LOB
- Opt-in AI coach
- Bump Worker `NEXT_PUBLIC_APP_VERSION` env to `0.2.0+`

## Next five tasks
1. Harden gated OrderTicket E2E (Day 6+ unlock → preview → next-session fill).
2. Scenario journal export + reversible reset backup UX.
3. WCAG 2.2 AA audit on scrubber + sticky bar.
4. Align Cloudflare env version string with package.
5. Optional R-multiple mark-up on filled virtual trades.

## Safety invariants
- Student decisions do not rewrite the seeded price path
- No look-ahead fills on the entry session
- No real money, leverage, or brokerage integration
