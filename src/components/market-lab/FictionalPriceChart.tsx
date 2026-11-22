"use client";

import { useMemo, useState } from "react";
import type { Candle } from "@/lib/market-lab/types";
import { formatMoney } from "@/lib/market-lab/engine";

export function FictionalPriceChart({
  candles,
  onSelect,
}: {
  candles: Candle[];
  onSelect?: (candle: Candle) => void;
}) {
  const [active, setActive] = useState<number | null>(null);
  const { path, w, h, min, max, coords } = useMemo(() => {
    const width = 420;
    const height = 200;
    const pad = 36;
    const prices = candles.map((c) => c.closeCents);
    const minP = Math.min(...prices) - 50;
    const maxP = Math.max(...prices) + 50;
    const coordsInner = candles.map((c, i) => {
      const x = pad + (i * (width - pad * 2)) / Math.max(1, candles.length - 1);
      const y = pad + ((maxP - c.closeCents) / (maxP - minP)) * (height - pad * 2);
      return { ...c, x, y };
    });
    const d = coordsInner
      .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(" ");
    return { path: d, w: width, h: height, min: minP, max: maxP, coords: coordsInner };
  }, [candles]);

  const selected = active != null ? candles[active] : null;

  return (
    <figure className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4">
      <figcaption className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--teal)]">
        <span>Fictional prices · Virtual money · No real-money trading</span>
        {candles.length ? (
          <span className="normal-case tracking-normal text-[var(--ink)]">
            Last visible close {formatMoney(candles[candles.length - 1]!.closeCents)}
          </span>
        ) : null}
      </figcaption>
      <div className="overflow-x-auto touch-pan-x">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          width="100%"
          role="img"
          aria-label="Fictional line chart of MGL closes. Time on horizontal axis, price on vertical axis."
          className="max-w-xl"
        >
          <line x1={36} y1={h - 36} x2={w - 36} y2={h - 36} stroke="var(--ink)" strokeWidth="1.5" />
          <line x1={36} y1={36} x2={36} y2={h - 36} stroke="var(--ink)" strokeWidth="1.5" />
          <text x={w / 2} y={h - 10} textAnchor="middle" className="fill-[var(--ink-soft)] text-[10px]">
            Time (sessions) →
          </text>
          <text
            x={14}
            y={h / 2}
            textAnchor="middle"
            transform={`rotate(-90 14 ${h / 2})`}
            className="fill-[var(--ink-soft)] text-[10px]"
          >
            Price →
          </text>
          <text x={4} y={42} className="fill-[var(--ink-soft)] text-[9px]">
            {formatMoney(max)}
          </text>
          <text x={4} y={h - 38} className="fill-[var(--ink-soft)] text-[9px]">
            {formatMoney(min)}
          </text>
          <path d={path} fill="none" stroke="var(--teal)" strokeWidth="2.5" />
          {coords.map((c, i) => (
            <circle
              key={c.session}
              cx={c.x}
              cy={c.y}
              r={active === i ? 7 : 4.5}
              fill="var(--lime)"
              stroke="var(--ink)"
              tabIndex={0}
              role="button"
              aria-label={`${c.label}: close ${formatMoney(c.closeCents)}. Select to explain.`}
              className="cursor-pointer outline-none focus-visible:stroke-[var(--cyan)]"
              onClick={() => {
                setActive(i);
                onSelect?.(c);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActive(i);
                  onSelect?.(c);
                }
              }}
            />
          ))}
        </svg>
      </div>
      {selected ? (
        <div className="mt-3 rounded-2xl bg-[color-mix(in_oklab,var(--cyan)_12%,transparent)] px-3 py-2 text-sm" role="status">
          <p className="font-semibold">
            {selected.label} — O {formatMoney(selected.openCents)} · H{" "}
            {formatMoney(selected.highCents)} · L {formatMoney(selected.lowCents)} · C{" "}
            {formatMoney(selected.closeCents)}
          </p>
          <p className="mt-1 text-[var(--ink-soft)]">
            Volume {selected.volume.toLocaleString()} is illustrative only. This candle summarises one
            ordered fictional session path — not live market data.
          </p>
        </div>
      ) : (
        <p className="mt-3 text-sm text-[var(--ink-soft)]">
          Tap or focus a point to see open, high, low, and close for that session.
        </p>
      )}
    </figure>
  );
}
