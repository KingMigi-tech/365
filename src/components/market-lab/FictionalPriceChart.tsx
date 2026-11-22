"use client";

import { useEffect, useMemo, useState } from "react";
import type { Candle } from "@/lib/market-lab/types";
import { formatMoney } from "@/lib/market-lab/engine";

type ChartMode = "candles" | "line";

function pctChange(from: number, to: number) {
  if (from <= 0) return 0;
  return ((to - from) / from) * 100;
}

export function FictionalPriceChart({
  candles,
  symbol = "MGL",
  onSelect,
}: {
  candles: Candle[];
  symbol?: string;
  onSelect?: (candle: Candle) => void;
}) {
  const [mode, setMode] = useState<ChartMode>("candles");
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    if (!candles.length) {
      setActive(null);
      return;
    }
    setActive((prev) => (prev == null || prev >= candles.length ? candles.length - 1 : prev));
  }, [candles]);

  const layout = useMemo(() => {
    const width = 720;
    const height = 420;
    const padL = 12;
    const padR = 64;
    const padT = 12;
    const volH = 72;
    const gap = 8;
    const priceBottom = height - volH - gap - 28;
    const priceTop = padT;
    const priceH = priceBottom - priceTop;
    const plotL = padL;
    const plotR = width - padR;
    const plotW = plotR - plotL;

    const highs = candles.map((c) => c.highCents);
    const lows = candles.map((c) => c.lowCents);
    const minP = Math.min(...lows, ...candles.map((c) => c.closeCents)) - 40;
    const maxP = Math.max(...highs, ...candles.map((c) => c.closeCents)) + 40;
    const range = Math.max(1, maxP - minP);
    const maxVol = Math.max(1, ...candles.map((c) => c.volume));

    const n = Math.max(1, candles.length);
    const slot = plotW / n;
    const bodyW = Math.max(3, Math.min(14, slot * 0.62));

    const yPrice = (cents: number) => priceTop + ((maxP - cents) / range) * priceH;
    const xCenter = (i: number) => plotL + slot * i + slot / 2;

    const volBottom = height - 28;
    const volTop = volBottom - volH;

    const gridYs = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      y: priceTop + t * priceH,
      cents: Math.round(maxP - t * range),
    }));

    return {
      width,
      height,
      plotL,
      plotR,
      plotW,
      priceTop,
      priceBottom,
      priceH,
      volTop,
      volBottom,
      minP,
      maxP,
      maxVol,
      slot,
      bodyW,
      yPrice,
      xCenter,
      gridYs,
      n,
    };
  }, [candles]);

  const selected = active != null ? candles[active] : null;
  const last = candles[candles.length - 1];
  const prev = candles.length > 1 ? candles[candles.length - 2] : null;
  const lastChange = last && prev ? last.closeCents - prev.closeCents : 0;
  const lastPct = last && prev ? pctChange(prev.closeCents, last.closeCents) : 0;
  const lastUp = lastChange >= 0;

  const selChange = selected
    ? selected.closeCents - selected.openCents
    : 0;
  const selPct = selected ? pctChange(selected.openCents, selected.closeCents) : 0;
  const selUp = selChange >= 0;

  function selectIndex(i: number) {
    setActive(i);
    const c = candles[i];
    if (c) onSelect?.(c);
  }

  return (
    <figure className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[#0b121b] text-[#d1d4dc] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
      {/* Symbol / OHLC strip — TradingView-like chart chrome */}
      <figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-white/10 px-3 py-2 text-[11px] sm:text-xs">
        <span className="font-semibold tracking-wide text-white">
          {symbol}
          <span className="ml-1.5 font-normal text-[#787b86]">· Fictional · 1S</span>
        </span>
        {selected ? (
          <span className="flex flex-wrap items-center gap-x-2 font-mono tabular-nums text-[#d1d4dc]">
            <span>
              O <span className="text-white">{formatMoney(selected.openCents)}</span>
            </span>
            <span>
              H <span className="text-white">{formatMoney(selected.highCents)}</span>
            </span>
            <span>
              L <span className="text-white">{formatMoney(selected.lowCents)}</span>
            </span>
            <span>
              C <span className="text-white">{formatMoney(selected.closeCents)}</span>
            </span>
            <span className={selUp ? "text-[#26a69a]" : "text-[#ef5350]"}>
              {selUp ? "+" : ""}
              {formatMoney(Math.abs(selChange)).replace("$", selChange >= 0 ? "" : "-")}{" "}
              ({selUp ? "+" : ""}
              {selPct.toFixed(2)}%) · {selUp ? "Up" : "Down"} session
            </span>
          </span>
        ) : last ? (
          <span className="font-mono tabular-nums text-[#787b86]">Hover a candle for OHLC</span>
        ) : null}
        <span className="ml-auto flex items-center gap-1">
          <button
            type="button"
            className={`rounded px-2 py-0.5 text-[10px] uppercase tracking-wider ${
              mode === "candles" ? "bg-white/15 text-white" : "text-[#787b86] hover:text-white"
            }`}
            aria-pressed={mode === "candles"}
            onClick={() => setMode("candles")}
          >
            Candles
          </button>
          <button
            type="button"
            className={`rounded px-2 py-0.5 text-[10px] uppercase tracking-wider ${
              mode === "line" ? "bg-white/15 text-white" : "text-[#787b86] hover:text-white"
            }`}
            aria-pressed={mode === "line"}
            onClick={() => setMode("line")}
          >
            Line
          </button>
        </span>
      </figcaption>

      <div className="relative">
        <div className="pointer-events-none absolute left-3 top-2 z-10 rounded bg-black/50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#26a69a]">
          Fictional prices · No real-money trading
        </div>
        {last ? (
          <div
            className={`pointer-events-none absolute right-16 top-2 z-10 rounded px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${
              lastUp ? "bg-[#26a69a]/text-[#0b121b]" : "bg-[#ef5350] text-white"
            }`}
            aria-live="polite"
          >
            {formatMoney(last.closeCents)}
          </div>
        ) : null}

        <div className="overflow-x-auto touch-pan-x">
          <svg
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            width="100%"
            role="img"
            aria-label={`${symbol} fictional ${mode === "candles" ? "candlestick" : "line"} chart. Price on the right, time along the bottom, volume below.`}
            className="min-w-[320px] select-none"
            onKeyDown={(e) => {
              if (active == null) return;
              if (e.key === "ArrowLeft" && active > 0) {
                e.preventDefault();
                selectIndex(active - 1);
              }
              if (e.key === "ArrowRight" && active < candles.length - 1) {
                e.preventDefault();
                selectIndex(active + 1);
              }
            }}
          >
            {/* Price pane background */}
            <rect
              x={0}
              y={0}
              width={layout.width}
              height={layout.priceBottom + 4}
              fill="#0b121b"
            />

            {/* Grid */}
            {layout.gridYs.map((g) => (
              <g key={g.y}>
                <line
                  x1={layout.plotL}
                  y1={g.y}
                  x2={layout.plotR}
                  y2={g.y}
                  stroke="#1e222d"
                  strokeWidth={1}
                />
                <text
                  x={layout.plotR + 8}
                  y={g.y + 3}
                  className="fill-[#787b86]"
                  style={{ fontSize: 10, fontFamily: "ui-monospace, monospace" }}
                >
                  {formatMoney(g.cents)}
                </text>
              </g>
            ))}

            {/* Volume pane */}
            <rect
              x={0}
              y={layout.volTop - 4}
              width={layout.width}
              height={layout.height - layout.volTop + 4}
              fill="#0b121b"
            />
            <line
              x1={layout.plotL}
              y1={layout.volTop - 4}
              x2={layout.plotR}
              y2={layout.volTop - 4}
              stroke="#1e222d"
              strokeWidth={1}
            />
            <text
              x={layout.plotL}
              y={layout.volTop + 10}
              className="fill-[#4c525e]"
              style={{ fontSize: 9 }}
            >
              Volume (illustrative)
            </text>

            {candles.map((c, i) => {
              const up = c.closeCents >= c.openCents;
              const fill = up ? "#26a69a" : "#ef5350";
              const x = layout.xCenter(i);
              const volH =
                (c.volume / layout.maxVol) * (layout.volBottom - layout.volTop - 8);
              return (
                <rect
                  key={`v-${c.session}`}
                  x={x - layout.bodyW / 2}
                  y={layout.volBottom - volH}
                  width={layout.bodyW}
                  height={Math.max(1, volH)}
                  fill={fill}
                  opacity={active === i ? 0.85 : 0.35}
                  pointerEvents="none"
                />
              );
            })}

            {/* Line mode */}
            {mode === "line" ? (
              <path
                d={candles
                  .map((c, i) => {
                    const cmd = i === 0 ? "M" : "L";
                    return `${cmd} ${layout.xCenter(i).toFixed(1)} ${layout.yPrice(c.closeCents).toFixed(1)}`;
                  })
                  .join(" ")}
                fill="none"
                stroke="#2962ff"
                strokeWidth={2}
              />
            ) : null}

            {/* Candles */}
            {mode === "candles"
              ? candles.map((c, i) => {
                  const up = c.closeCents >= c.openCents;
                  const stroke = up ? "#26a69a" : "#ef5350";
                  const x = layout.xCenter(i);
                  const yOpen = layout.yPrice(c.openCents);
                  const yClose = layout.yPrice(c.closeCents);
                  const yHigh = layout.yPrice(c.highCents);
                  const yLow = layout.yPrice(c.lowCents);
                  const bodyTop = Math.min(yOpen, yClose);
                  const bodyH = Math.max(1.5, Math.abs(yClose - yOpen));
                  return (
                    <g key={c.session}>
                      <line
                        x1={x}
                        y1={yHigh}
                        x2={x}
                        y2={yLow}
                        stroke={stroke}
                        strokeWidth={1.25}
                      />
                      <rect
                        x={x - layout.bodyW / 2}
                        y={bodyTop}
                        width={layout.bodyW}
                        height={bodyH}
                        fill={up ? stroke : "#0b121b"}
                        stroke={stroke}
                        strokeWidth={1.25}
                      />
                    </g>
                  );
                })
              : null}

            {/* Hit targets + focus rings */}
            {candles.map((c, i) => {
              const x = layout.xCenter(i);
              const up = c.closeCents >= c.openCents;
              return (
                <rect
                  key={`hit-${c.session}`}
                  x={x - layout.slot / 2}
                  y={layout.priceTop}
                  width={layout.slot}
                  height={layout.priceH}
                  fill={active === i ? "rgba(41,98,255,0.08)" : "transparent"}
                  tabIndex={0}
                  role="button"
                  aria-label={`${c.label}: open ${formatMoney(c.openCents)}, high ${formatMoney(c.highCents)}, low ${formatMoney(c.lowCents)}, close ${formatMoney(c.closeCents)}. ${up ? "Up" : "Down"} session. Select to explain.`}
                  className="cursor-crosshair outline-none focus-visible:stroke-[#2962ff]"
                  onMouseEnter={() => selectIndex(i)}
                  onFocus={() => selectIndex(i)}
                  onClick={() => selectIndex(i)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      selectIndex(i);
                    }
                  }}
                />
              );
            })}

            {/* Crosshair */}
            {active != null ? (
              <>
                <line
                  x1={layout.xCenter(active)}
                  y1={layout.priceTop}
                  x2={layout.xCenter(active)}
                  y2={layout.volBottom}
                  stroke="#2962ff"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                  opacity={0.7}
                  pointerEvents="none"
                />
                <line
                  x1={layout.plotL}
                  y1={layout.yPrice(candles[active]!.closeCents)}
                  x2={layout.plotR}
                  y2={layout.yPrice(candles[active]!.closeCents)}
                  stroke="#2962ff"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                  opacity={0.45}
                  pointerEvents="none"
                />
              </>
            ) : null}

            {/* Last price tag on scale */}
            {last ? (
              <g pointerEvents="none">
                <rect
                  x={layout.plotR + 2}
                  y={layout.yPrice(last.closeCents) - 9}
                  width={58}
                  height={18}
                  rx={2}
                  fill={lastUp ? "#26a69a" : "#ef5350"}
                />
                <text
                  x={layout.plotR + 31}
                  y={layout.yPrice(last.closeCents) + 4}
                  textAnchor="middle"
                  fill={lastUp ? "#0b121b" : "#fff"}
                  style={{ fontSize: 10, fontFamily: "ui-monospace, monospace", fontWeight: 600 }}
                >
                  {formatMoney(last.closeCents).replace("$", "")}
                </text>
              </g>
            ) : null}

            {/* Time labels */}
            {candles.map((c, i) => {
              const show =
                candles.length <= 12 ||
                i === 0 ||
                i === candles.length - 1 ||
                i % Math.ceil(candles.length / 6) === 0;
              if (!show) return null;
              return (
                <text
                  key={`t-${c.session}`}
                  x={layout.xCenter(i)}
                  y={layout.height - 10}
                  textAnchor="middle"
                  className="fill-[#787b86]"
                  style={{ fontSize: 10, fontFamily: "ui-monospace, monospace" }}
                >
                  {c.label}
                </text>
              );
            })}
          </svg>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-3 py-2 text-[11px] text-[#787b86]">
        <p>
          {selected
            ? `${selected.label} selected — wick = high/low, body = open→close. Volume is illustrative, not real liquidity.`
            : "Tap or arrow-key through sessions. Same seeded path drives every zoom and candle."}
        </p>
        <p className="font-mono tabular-nums">
          {last ? (
            <>
              Last {formatMoney(last.closeCents)}{" "}
              <span className={lastUp ? "text-[#26a69a]" : "text-[#ef5350]"}>
                {lastUp ? "+" : ""}
                {lastPct.toFixed(2)}%
              </span>
            </>
          ) : null}
        </p>
      </div>
    </figure>
  );
}
