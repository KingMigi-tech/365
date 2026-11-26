"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";

export function isValidOhlc(open: number, high: number, low: number, close: number) {
  return low <= Math.min(open, close) && Math.max(open, close) <= high && low <= high;
}

const PRESET = { open: 21, high: 25, low: 20, close: 24 };

export function OhlcCandleBuilder({
  onValidComplete,
}: {
  onValidComplete?: () => void;
}) {
  const [open, setOpen] = useState(PRESET.open);
  const [high, setHigh] = useState(PRESET.high);
  const [low, setLow] = useState(PRESET.low);
  const [close, setClose] = useState(PRESET.close);
  const [confirmed, setConfirmed] = useState(false);

  const valid = isValidOhlc(open, high, low, close);
  const { yOpen, yHigh, yLow, yClose, bodyTop, bodyH } = useMemo(() => {
    const min = Math.min(open, high, low, close) - 1;
    const max = Math.max(open, high, low, close) + 1;
    const scale = (v: number) => 20 + ((max - v) / (max - min)) * 120;
    const yo = scale(open);
    const yc = scale(close);
    return {
      yOpen: yo,
      yHigh: scale(high),
      yLow: scale(low),
      yClose: yc,
      bodyTop: Math.min(yo, yc),
      bodyH: Math.max(4, Math.abs(yo - yc)),
    };
  }, [open, high, low, close]);

  return (
    <div className="space-y-4 rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--teal)]">
        OHLC candle builder (fictional)
      </p>
      <p className="text-sm text-[var(--ink-soft)]">
        Adjust Open, High, Low, Close. Valid candles always satisfy{" "}
        <span className="font-mono text-[var(--ink)]">low ≤ min(open,close) ≤ max(open,close) ≤ high</span>.
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        {(
          [
            ["Open", open, setOpen],
            ["High", high, setHigh],
            ["Low", low, setLow],
            ["Close", close, setClose],
          ] as const
        ).map(([label, value, set]) => (
          <label key={label} className="block text-sm">
            {label}
            <input
              type="number"
              className="mt-1 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2"
              value={value}
              onChange={(e) => {
                setConfirmed(false);
                set(Number(e.target.value));
              }}
              aria-invalid={!valid}
            />
          </label>
        ))}
      </div>

      <svg viewBox="0 0 120 160" width="120" height="160" role="img" aria-label="Candle preview">
        <line x1={60} x2={60} y1={yHigh} y2={yLow} stroke="var(--ink)" strokeWidth="2" />
        <rect
          x={46}
          y={bodyTop}
          width={28}
          height={bodyH}
          fill={close >= open ? "var(--teal)" : "var(--danger)"}
          stroke="var(--ink)"
        />
        <text x={8} y={yOpen + 4} className="fill-[var(--ink-soft)] text-[8px]">
          O
        </text>
        <text x={92} y={yHigh + 4} className="fill-[var(--ink-soft)] text-[8px]">
          H
        </text>
        <text x={92} y={yLow + 4} className="fill-[var(--ink-soft)] text-[8px]">
          L
        </text>
        <text x={8} y={yClose + 4} className="fill-[var(--ink-soft)] text-[8px]">
          C
        </text>
      </svg>

      <p
        className={cn("text-sm", valid ? "text-[var(--success)]" : "text-[var(--danger)]")}
        role="status"
        aria-label={valid ? "Valid OHLC" : "Invalid"}
      >
        {valid
          ? "Valid OHLC — invariant holds."
          : "Invalid — fix numbers so low is the floor and high is the ceiling."}
      </p>

      <button
        type="button"
        disabled={!valid}
        className="rounded-full bg-[var(--lime)] px-4 py-2 text-sm font-semibold text-[var(--lime-ink)] disabled:opacity-50"
        onClick={() => {
          setConfirmed(true);
          onValidComplete?.();
        }}
      >
        Confirm this candle
      </button>
      {confirmed ? (
        <p className="text-sm text-[var(--ink-soft)]">Saved as educational practice — not a live order.</p>
      ) : null}
    </div>
  );
}
