# Market Lab Chart V2

Architecture, licensing, and simulation-safety notes for the Market Lab learning terminal.

## Current behaviour (before this change)

- `FictionalPriceChart` drew revealed sessions with custom SVG: candles or line, MA9, a volume strip, a fake hover crosshair, and a session playhead.
- The chart received only `visibleScenario()` candles, so unrevealed sessions were already omitted from the series.
- The live tape printed the current session path (~220 ms × 24 ticks).
- **Decision-gate bug:** `MarketLabClient` defaulted `streamOn` to `true`. When the tape finished, `onTapeComplete` called `revealNextSession()` automatically. Learners could skip the Wait / plan gate.
- Zoom, pan, and a professional price/time axis were not available.

The fictional engine, seed, `engineVersion`, save key `miguel365.marketlab.v1`, trades, cash, holdings, Academy unlocks, AI Mentor, and Life Engine are unchanged.

## Library comparison

| Need | Custom SVG (previous) | TradingView Lightweight Charts 5.4.0 |
|---|---|---|
| Candles, wicks, volume | Hand-drawn, limited | Native candlestick + histogram series |
| Crosshair OHLC | Hover rectangles | Built-in crosshair + scale labels |
| Zoom / pan | Horizontal scroll only | Mouse, wheel, pinch, axis drag |
| Responsive axes | Fixed viewBox | Auto-sized canvas + price/time scales |
| RSI pane | Not present | Native extra pane |
| Bundle / SSR | None / easy | Client-only canvas library |
| License | First-party | Apache-2.0 plus TradingView attribution |

**Decision:** replace the SVG renderer with the official `lightweight-charts` package. The Journey keeps its own chrome, copy, lime/teal identity, and fictional MGL engine. The chart is a view over existing OHLC, volume, and path data. Scenario seeds and saved progress stay on the current store.

Prices stay integer cents in the engine. The chart view converts cents to dollars for axis labels only.

Session indexes map to a fictional UTC clock (`2024-01-01 + session days`) so the time scale stays ordered. Axis ticks show the existing session labels (`S12`, `W3`), not real exchange dates.

## Data and safety

- Chart input is still `visible.candles` from `visibleScenario()`. Future candles, news, and regimes remain hidden.
- The forming candle is built only from the **current revealed** session path via `formingCandleFromPath`.
- Indicators (MA9, SMA20, EMA12, RSI14) are calculated from the displayed close series. They never read unrevealed sessions.
- Play / Pause / Replay tape / Speed control the current session print. Completing the tape does **not** call `revealNextSession`.
- **Next session** calls the existing plan-and-reveal path (`recordDecision` + `revealNextSession`). A short reason is still required.
- Deterministic seeds are preserved. Decisions still do not rewrite the path.

## Licensing and attribution

`lightweight-charts@5.4.0` is licensed under Apache License 2.0. TradingView also requires:

1. Name TradingView as the product creator.
2. Include the NOTICE attribution: `Copyright © TradingView, Inc.` and `https://www.tradingview.com/`.
3. Link to https://www.tradingview.com/ on a user-visible page. The library `attributionLogo` satisfies the link requirement; Market Lab also shows a text credit under the chart.

See:

- `node_modules/lightweight-charts/LICENSE`
- `docs/third-party/lightweight-charts-NOTICE.txt`
- Chart footer + in-chart attribution logo on `/lab`

This is a charting library only. Market Lab still has no real-money trading, brokerage connection, or live exchange data.

## Out of scope

- Trade execution rules, cash, orders, holdings, simulated returns
- Academy unlock requirements
- Saved Market Lab schema (`version: 1`)
- AI Mentor logic
- Life Engine
- Pixel-copy of the TradingView product UI
