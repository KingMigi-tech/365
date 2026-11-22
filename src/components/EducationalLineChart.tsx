"use client";

import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";

/** Deterministic educational sample — explicitly fictional. */
export const SAMPLE_CLOSES = [
  { label: "Mon", price: 20 },
  { label: "Tue", price: 22 },
  { label: "Wed", price: 21 },
  { label: "Thu", price: 24 },
  { label: "Fri", price: 23 },
];

/** One fictional candle for OHLC walkthrough (Day 6+). */
export const SAMPLE_CANDLE = {
  label: "Thu",
  open: 21,
  high: 25,
  low: 20,
  close: 24,
};

const OHLC_STEPS = [
  { key: "open", label: "Open", value: SAMPLE_CANDLE.open, hint: "First price of the period" },
  { key: "high", label: "High", value: SAMPLE_CANDLE.high, hint: "Highest price in the period" },
  { key: "low", label: "Low", value: SAMPLE_CANDLE.low, hint: "Lowest price in the period" },
  { key: "close", label: "Close", value: SAMPLE_CANDLE.close, hint: "Last price of the period" },
] as const;

export function EducationalLineChart({
  points = SAMPLE_CLOSES,
  interactive = true,
  allowCandleView = false,
  showOhlcWalkthrough = false,
}: {
  points?: { label: string; price: number }[];
  interactive?: boolean;
  /** Candle view only after OHLC foundations (Day 6+). */
  allowCandleView?: boolean;
  showOhlcWalkthrough?: boolean;
}) {
  const [view, setView] = useState<"line" | "candle">("line");
  const [active, setActive] = useState<number | null>(null);
  const [ohlcStep, setOhlcStep] = useState(0);

  useEffect(() => {
    if (!showOhlcWalkthrough || view !== "candle") return;
    const id = window.setInterval(() => {
      setOhlcStep((s) => (s + 1) % OHLC_STEPS.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, [showOhlcWalkthrough, view]);

  const { min, max, path, coords } = useMemo(() => {
    const prices = points.map((p) => p.price);
    const candlePrices = [SAMPLE_CANDLE.open, SAMPLE_CANDLE.high, SAMPLE_CANDLE.low, SAMPLE_CANDLE.close];
    const all = allowCandleView ? [...prices, ...candlePrices] : prices;
    const minP = Math.min(...all) - 1;
    const maxP = Math.max(...all) + 1;
    const w = 320;
    const h = 160;
    const pad = 28;
    const coordsInner = points.map((p, i) => {
      const x = pad + (i * (w - pad * 2)) / Math.max(1, points.length - 1);
      const y = pad + ((maxP - p.price) / (maxP - minP)) * (h - pad * 2);
      return { ...p, x, y };
    });
    const d = coordsInner
      .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(" ");
    return { min: minP, max: maxP, path: d, coords: coordsInner };
  }, [points, allowCandleView]);

  const w = 320;
  const h = 160;
  const yFor = (price: number) => 28 + ((max - price) / (max - min)) * (h - 56);
  const candleX = w / 2;
  const bodyTop = yFor(Math.max(SAMPLE_CANDLE.open, SAMPLE_CANDLE.close));
  const bodyBottom = yFor(Math.min(SAMPLE_CANDLE.open, SAMPLE_CANDLE.close));
  const highY = yFor(SAMPLE_CANDLE.high);
  const lowY = yFor(SAMPLE_CANDLE.low);
  const step = OHLC_STEPS[ohlcStep];

  return (
    <figure className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4">
      <figcaption className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--teal)]">
        Educational sample data (fictional) — not live market prices
      </figcaption>

      {allowCandleView ? (
        <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Chart view">
          <button
            type="button"
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-medium",
              view === "line"
                ? "bg-[var(--ink)] text-[var(--lime)]"
                : "border border-[var(--border)] text-[var(--ink)]",
            )}
            aria-pressed={view === "line"}
            onClick={() => setView("line")}
          >
            Line view
          </button>
          <button
            type="button"
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-medium",
              view === "candle"
                ? "bg-[var(--ink)] text-[var(--lime)]"
                : "border border-[var(--border)] text-[var(--ink)]",
            )}
            aria-pressed={view === "candle"}
            onClick={() => setView("candle")}
          >
            One candle (OHLC)
          </button>
        </div>
      ) : null}

      <div className="overflow-x-auto touch-pan-x">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          width="100%"
          role="img"
          aria-label={
            view === "line"
              ? "Line chart with time on the horizontal axis and price on the vertical axis"
              : "Single educational candlestick showing open high low close"
          }
          className="max-w-md select-none"
        >
          {[0, 1, 2, 3].map((i) => {
            const y = 28 + i * ((h - 56) / 3);
            return (
              <line
                key={i}
                x1={28}
                x2={w - 28}
                y1={y}
                y2={y}
                stroke="color-mix(in oklab, var(--ink) 12%, transparent)"
              />
            );
          })}
          <line x1={28} y1={h - 28} x2={w - 28} y2={h - 28} stroke="var(--ink)" strokeWidth="1.5" />
          <line x1={28} y1={28} x2={28} y2={h - 28} stroke="var(--ink)" strokeWidth="1.5" />
          <text x={w / 2} y={h - 6} textAnchor="middle" className="fill-[var(--ink-soft)] text-[10px]">
            Time →
          </text>
          <text
            x={12}
            y={h / 2}
            textAnchor="middle"
            transform={`rotate(-90 12 ${h / 2})`}
            className="fill-[var(--ink-soft)] text-[10px]"
          >
            Price →
          </text>
          <text x={4} y={34} className="fill-[var(--ink-soft)] text-[9px]">
            {max.toFixed(0)}
          </text>
          <text x={4} y={h - 30} className="fill-[var(--ink-soft)] text-[9px]">
            {min.toFixed(0)}
          </text>

          {view === "line" ? (
            <>
              <path d={path} fill="none" stroke="var(--teal)" strokeWidth="2.5" />
              {coords.map((c, i) => (
                <g key={c.label}>
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={interactive && active === i ? 6 : 4}
                    fill="var(--lime)"
                    stroke="var(--ink)"
                    tabIndex={interactive ? 0 : undefined}
                    role={interactive ? "button" : undefined}
                    aria-label={`${c.label}: price ${c.price}`}
                    onClick={() => interactive && setActive(i)}
                    onKeyDown={(e) => {
                      if (!interactive) return;
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setActive(i);
                      }
                    }}
                    className="cursor-pointer outline-none focus-visible:stroke-[var(--cyan)]"
                  />
                  <text
                    x={c.x}
                    y={h - 14}
                    textAnchor="middle"
                    className="fill-[var(--ink-soft)] text-[9px]"
                  >
                    {c.label}
                  </text>
                </g>
              ))}
            </>
          ) : (
            <>
              <line
                x1={candleX}
                x2={candleX}
                y1={highY}
                y2={lowY}
                stroke="var(--ink)"
                strokeWidth="2"
              />
              <rect
                x={candleX - 14}
                y={bodyTop}
                width={28}
                height={Math.max(4, bodyBottom - bodyTop)}
                fill="var(--teal)"
                stroke="var(--ink)"
                strokeWidth="1.5"
              />
              {showOhlcWalkthrough ? (
                <circle
                  cx={candleX + 22}
                  cy={yFor(step.value)}
                  r={5}
                  fill="var(--lime)"
                  stroke="var(--ink)"
                >
                  <title>{`${step.label}: ${step.value}`}</title>
                </circle>
              ) : null}
              <text
                x={candleX}
                y={h - 14}
                textAnchor="middle"
                className="fill-[var(--ink-soft)] text-[9px]"
              >
                {SAMPLE_CANDLE.label} (sample)
              </text>
            </>
          )}
        </svg>
      </div>

      {view === "line" ? (
        active !== null ? (
          <p
            className="mt-3 rounded-xl bg-[color-mix(in_oklab,var(--cyan)_14%,transparent)] px-3 py-2 text-sm"
            role="status"
          >
            {points[active].label}: price {points[active].price} (educational sample)
          </p>
        ) : (
          <p className="mt-3 text-sm text-[var(--ink-soft)]">
            Tap, click, or focus a point to read its time label and price.
          </p>
        )
      ) : (
        <div className="mt-3 space-y-2" role="status">
          {showOhlcWalkthrough ? (
            <p className="rounded-xl bg-[color-mix(in_oklab,var(--cyan)_14%,transparent)] px-3 py-2 text-sm">
              Highlighting <strong>{step.label}</strong> = {step.value}. {step.hint}.
            </p>
          ) : null}
          <p className="text-sm text-[var(--ink-soft)]">
            Sample candle O={SAMPLE_CANDLE.open} H={SAMPLE_CANDLE.high} L={SAMPLE_CANDLE.low} C=
            {SAMPLE_CANDLE.close}. Invariant: low ≤ open/close ≤ high.
          </p>
          {showOhlcWalkthrough ? (
            <div className="flex flex-wrap gap-2">
              {OHLC_STEPS.map((s, i) => (
                <button
                  key={s.key}
                  type="button"
                  className={cn(
                    "rounded-full px-3 py-1 text-xs",
                    i === ohlcStep
                      ? "bg-[var(--ink)] text-[var(--lime)]"
                      : "border border-[var(--border)]",
                  )}
                  onClick={() => setOhlcStep(i)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </figure>
  );
}
