"use client";

import { useMemo, useState } from "react";
import type { Candle, TimeframeId } from "@/lib/market-lab/types";
import { aggregateCandles, formatMoney, structureForSession } from "@/lib/market-lab/engine";

type ChartMode = "candles" | "line";

function pctChange(from: number, to: number) {
  if (from <= 0) return 0;
  return ((to - from) / from) * 100;
}

export function FictionalPriceChart({
  candles,
  symbol = "MGL",
  onSelect,
  playheadIndex,
  onPlayheadChange,
}: {
  candles: Candle[];
  symbol?: string;
  onSelect?: (candle: Candle) => void;
  /** Controlled scrub index into session candles (0..n-1). */
  playheadIndex?: number;
  onPlayheadChange?: (index: number) => void;
}) {
  const [mode, setMode] = useState<ChartMode>("candles");
  const [tf, setTf] = useState<TimeframeId>("1S");
  const [showMa, setShowMa] = useState(true);
  const [localIndex, setLocalIndex] = useState<number | null>(null);

  const sessionCandles = candles;
  const displayCandles = useMemo(
    () => (tf === "1W" ? aggregateCandles(sessionCandles, 5) : sessionCandles),
    [sessionCandles, tf],
  );

  /** Simple MA(9) on closes — educational overlay, not a signal. */
  const ma9 = useMemo(() => {
    const period = 9;
    return displayCandles.map((_, i) => {
      if (i + 1 < period) return null;
      let sum = 0;
      for (let j = i - period + 1; j <= i; j++) sum += displayCandles[j]!.closeCents;
      return sum / period;
    });
  }, [displayCandles]);

  const active = useMemo(() => {
    if (!displayCandles.length) return null;
    if (tf === "1S" && playheadIndex != null) {
      return Math.min(Math.max(0, playheadIndex), displayCandles.length - 1);
    }
    if (localIndex != null && localIndex < displayCandles.length) return localIndex;
    return displayCandles.length - 1;
  }, [displayCandles, localIndex, playheadIndex, tf]);

  const layout = useMemo(() => {
    const width = 920;
    const height = 500;
    const padL = 8;
    const padR = 62;
    const padT = 8;
    const volH = 64;
    const gap = 6;
    const priceBottom = height - volH - gap - 26;
    const priceTop = padT;
    const priceH = priceBottom - priceTop;
    const plotL = padL;
    const plotR = width - padR;
    const plotW = plotR - plotL;

    const highs = displayCandles.map((c) => c.highCents);
    const lows = displayCandles.map((c) => c.lowCents);
    const minP = Math.min(...lows, ...displayCandles.map((c) => c.closeCents)) - 40;
    const maxP = Math.max(...highs, ...displayCandles.map((c) => c.closeCents)) + 40;
    const range = Math.max(1, maxP - minP);
    const maxVol = Math.max(1, ...displayCandles.map((c) => c.volume));

    const n = Math.max(1, displayCandles.length);
    const slot = plotW / n;
    const bodyW = Math.max(2.5, Math.min(12, slot * 0.62));

    const yPrice = (cents: number) => priceTop + ((maxP - cents) / range) * priceH;
    const xCenter = (i: number) => plotL + slot * i + slot / 2;
    const volBottom = height - 26;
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
      priceTop,
      priceBottom,
      priceH,
      volTop,
      volBottom,
      maxVol,
      slot,
      bodyW,
      yPrice,
      xCenter,
      gridYs,
    };
  }, [displayCandles]);

  const selected = active != null ? displayCandles[active] : null;
  const last = displayCandles[displayCandles.length - 1];
  const prev = displayCandles.length > 1 ? displayCandles[displayCandles.length - 2] : null;
  const lastChange = last && prev ? last.closeCents - prev.closeCents : 0;
  const lastPct = last && prev ? pctChange(prev.closeCents, last.closeCents) : 0;
  const lastUp = lastChange >= 0;

  const selChange = selected ? selected.closeCents - selected.openCents : 0;
  const selPct = selected ? pctChange(selected.openCents, selected.closeCents) : 0;
  const selUp = selChange >= 0;

  const structure =
    selected && tf === "1S"
      ? structureForSession(
          sessionCandles,
          sessionCandles.findIndex((c) => c.session === selected.session),
        )
      : null;

  function selectIndex(i: number) {
    setLocalIndex(i);
    const c = displayCandles[i];
    if (c) onSelect?.(c);
    if (tf === "1S") onPlayheadChange?.(i);
  }

  return (
    <figure className="flex h-full min-h-[320px] flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0b121b] text-[#d1d4dc] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
      <figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-white/10 px-3 py-1.5 text-[11px] sm:text-xs">
        <span className="font-semibold tracking-wide text-white">
          {symbol}
          <span className="ml-1.5 font-normal text-[#787b86]">· Fictional · {tf}</span>
        </span>
        <span className="rounded bg-[#26a69a]/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#26a69a]">
          Fictional · Virtual · No real money
        </span>
        {selected ? (
          <span className="flex flex-wrap items-center gap-x-2 font-mono tabular-nums">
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
              {selUp ? "+" : "−"}
              {formatMoney(Math.abs(selChange)).replace("$", "")} ({selUp ? "+" : ""}
              {selPct.toFixed(2)}%) · {selUp ? "Up" : "Down"}
            </span>
          </span>
        ) : null}
        <span className="ml-auto flex items-center gap-1">
          {(["1S", "1W"] as TimeframeId[]).map((id) => (
            <button
              key={id}
              type="button"
              className={`rounded px-2 py-0.5 text-[10px] uppercase tracking-wider ${
                tf === id ? "bg-white/15 text-white" : "text-[#787b86] hover:text-white"
              }`}
              aria-pressed={tf === id}
              onClick={() => setTf(id)}
            >
              {id}
            </button>
          ))}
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
          <button
            type="button"
            className={`rounded px-2 py-0.5 text-[10px] uppercase tracking-wider ${
              showMa ? "bg-white/15 text-[#f5a623]" : "text-[#787b86] hover:text-white"
            }`}
            aria-pressed={showMa}
            onClick={() => setShowMa((v) => !v)}
            title="Moving average of closes — illustrative, not a trade signal"
          >
            MA9
          </button>
        </span>
      </figcaption>

      <div className="relative min-h-0 flex-1">
        {last ? (
          <div
            className={`pointer-events-none absolute right-16 top-2 z-10 rounded px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${
              lastUp ? "bg-[#26a69a] text-[#0b121b]" : "bg-[#ef5350] text-white"
            }`}
          >
            {formatMoney(last.closeCents)}
          </div>
        ) : null}

        <div className="h-full overflow-x-auto touch-pan-x">
          <svg
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            width="100%"
            height="100%"
            role="img"
            aria-label={`${symbol} fictional ${mode} chart at ${tf}. Use the scrubber or arrow keys to move the playhead.`}
            className="min-h-[280px] min-w-[320px] select-none"
          >
            <rect x={0} y={0} width={layout.width} height={layout.priceBottom + 4} fill="#0b121b" />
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
                  x={layout.plotR + 6}
                  y={g.y + 3}
                  fill="#787b86"
                  style={{ fontSize: 10, fontFamily: "ui-monospace, monospace" }}
                >
                  {formatMoney(g.cents)}
                </text>
              </g>
            ))}

            <text x={layout.plotL} y={layout.volTop + 10} fill="#4c525e" style={{ fontSize: 9 }}>
              Volume (illustrative)
            </text>
            {displayCandles.map((c, i) => {
              const up = c.closeCents >= c.openCents;
              const fill = up ? "#26a69a" : "#ef5350";
              const x = layout.xCenter(i);
              const volH =
                (c.volume / layout.maxVol) * (layout.volBottom - layout.volTop - 8);
              return (
                <rect
                  key={`v-${c.session}-${c.label}`}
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

            {mode === "line" ? (
              <path
                d={displayCandles
                  .map((c, i) => {
                    const cmd = i === 0 ? "M" : "L";
                    return `${cmd} ${layout.xCenter(i).toFixed(1)} ${layout.yPrice(c.closeCents).toFixed(1)}`;
                  })
                  .join(" ")}
                fill="none"
                stroke="#2962ff"
                strokeWidth={2}
              />
            ) : (
              displayCandles.map((c, i) => {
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
                  <g key={`${c.session}-${c.label}`}>
                    <line x1={x} y1={yHigh} x2={x} y2={yLow} stroke={stroke} strokeWidth={1.4} />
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
            )}

            {showMa ? (
              <path
                d={ma9
                  .map((v, i) => {
                    if (v == null) return null;
                    const cmd = i === 8 || ma9[i - 1] == null ? "M" : "L";
                    return `${cmd} ${layout.xCenter(i).toFixed(1)} ${layout.yPrice(v).toFixed(1)}`;
                  })
                  .filter(Boolean)
                  .join(" ")}
                fill="none"
                stroke="#f5a623"
                strokeWidth={1.5}
                opacity={0.9}
                pointerEvents="none"
              />
            ) : null}

            {displayCandles.map((c, i) => (
              <rect
                key={`hit-${c.session}-${c.label}`}
                x={layout.xCenter(i) - layout.slot / 2}
                y={layout.priceTop}
                width={layout.slot}
                height={layout.priceH}
                fill={active === i ? "rgba(41,98,255,0.1)" : "transparent"}
                tabIndex={-1}
                role="presentation"
                aria-hidden
                className="cursor-crosshair"
                onMouseEnter={() => selectIndex(i)}
                onClick={() => selectIndex(i)}
              />
            ))}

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
                  opacity={0.75}
                  pointerEvents="none"
                />
                <line
                  x1={layout.plotL}
                  y1={layout.yPrice(displayCandles[active]!.closeCents)}
                  x2={layout.plotR}
                  y2={layout.yPrice(displayCandles[active]!.closeCents)}
                  stroke="#2962ff"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                  opacity={0.4}
                  pointerEvents="none"
                />
              </>
            ) : null}

            {last ? (
              <g pointerEvents="none">
                <rect
                  x={layout.plotR + 2}
                  y={layout.yPrice(last.closeCents) - 9}
                  width={56}
                  height={18}
                  rx={2}
                  fill={lastUp ? "#26a69a" : "#ef5350"}
                />
                <text
                  x={layout.plotR + 30}
                  y={layout.yPrice(last.closeCents) + 4}
                  textAnchor="middle"
                  fill={lastUp ? "#0b121b" : "#fff"}
                  style={{ fontSize: 10, fontFamily: "ui-monospace, monospace", fontWeight: 600 }}
                >
                  {formatMoney(last.closeCents).replace("$", "")}
                </text>
              </g>
            ) : null}

            {displayCandles.map((c, i) => {
              const show =
                displayCandles.length <= 10 ||
                i === 0 ||
                i === displayCandles.length - 1 ||
                i % Math.ceil(displayCandles.length / 6) === 0;
              if (!show) return null;
              return (
                <text
                  key={`t-${c.label}`}
                  x={layout.xCenter(i)}
                  y={layout.height - 8}
                  textAnchor="middle"
                  fill="#787b86"
                  style={{ fontSize: 10, fontFamily: "ui-monospace, monospace" }}
                >
                  {c.label}
                </text>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Replay scrubber — single focusable control */}
      {tf === "1S" && sessionCandles.length > 1 ? (
        <div className="flex items-center gap-3 border-t border-white/10 px-3 py-2">
          <input
            id="lab-playhead"
            type="range"
            min={0}
            max={sessionCandles.length - 1}
            value={active ?? sessionCandles.length - 1}
            onChange={(e) => selectIndex(Number(e.target.value))}
            className="h-2 w-full accent-[#2962ff]"
            aria-label="Session playhead"
            aria-valuetext={`Session ${(active ?? 0) + 1} of ${sessionCandles.length}`}
          />
          <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#787b86]">
            {(active ?? 0) + 1}/{sessionCandles.length}
          </span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-3 py-1.5 text-[11px] text-[#787b86]">
        <p>
          {structure
            ? structure.summary
            : tf === "1W"
              ? "Weekly bars aggregate five sessions from the same seeded path."
              : showMa
                ? "MA9 follows closes only — a teaching overlay, not a buy/sell signal."
                : "Scrub history · future sessions stay hidden until Reveal."}
        </p>
        {last ? (
          <p className="font-mono tabular-nums">
            Last {formatMoney(last.closeCents)}{" "}
            <span className={lastUp ? "text-[#26a69a]" : "text-[#ef5350]"}>
              {lastUp ? "+" : ""}
              {lastPct.toFixed(2)}%
            </span>
          </p>
        ) : null}
      </div>
    </figure>
  );
}
