/**
 * Teaching overlays computed from revealed closes only.
 * These never look ahead and never rewrite the seeded price path.
 */

export type IndicatorId = "ma9" | "sma20" | "ema12" | "rsi14";

export type IndicatorKind = "overlay" | "oscillator";

export type IndicatorDef = {
  id: IndicatorId;
  label: string;
  kind: IndicatorKind;
  period: number;
  method: "sma" | "ema" | "rsi";
  defaultOn: boolean;
  hint: string;
};

/** Extensible catalogue — add a row here, then the chart toolbar can toggle it. */
export const INDICATOR_DEFS: IndicatorDef[] = [
  {
    id: "ma9",
    label: "MA9",
    kind: "overlay",
    period: 9,
    method: "sma",
    defaultOn: true,
    hint: "Nine-session simple average of closes — a teaching overlay, not a trade signal.",
  },
  {
    id: "sma20",
    label: "SMA20",
    kind: "overlay",
    period: 20,
    method: "sma",
    defaultOn: false,
    hint: "Twenty-session simple moving average.",
  },
  {
    id: "ema12",
    label: "EMA12",
    kind: "overlay",
    period: 12,
    method: "ema",
    defaultOn: false,
    hint: "Twelve-session exponential moving average.",
  },
  {
    id: "rsi14",
    label: "RSI14",
    kind: "oscillator",
    period: 14,
    method: "rsi",
    defaultOn: false,
    hint: "Fourteen-session relative strength index on a 0–100 pane.",
  },
];

export function sma(values: number[], period: number): (number | null)[] {
  if (period <= 0) throw new Error("SMA period must be positive.");
  return values.map((_, i) => {
    if (i + 1 < period) return null;
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) sum += values[j]!;
    return sum / period;
  });
}

export function ema(values: number[], period: number): (number | null)[] {
  if (period <= 0) throw new Error("EMA period must be positive.");
  const out: (number | null)[] = Array.from({ length: values.length }, () => null);
  if (values.length < period) return out;
  const k = 2 / (period + 1);
  let prev = 0;
  for (let i = 0; i < period; i++) prev += values[i]!;
  prev /= period;
  out[period - 1] = prev;
  for (let i = period; i < values.length; i++) {
    prev = values[i]! * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

/** Wilder RSI. First value appears at index `period`. */
export function rsi(values: number[], period: number): (number | null)[] {
  if (period <= 0) throw new Error("RSI period must be positive.");
  const out: (number | null)[] = Array.from({ length: values.length }, () => null);
  if (values.length <= period) return out;

  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const delta = values[i]! - values[i - 1]!;
    if (delta >= 0) gain += delta;
    else loss -= delta;
  }
  let avgGain = gain / period;
  let avgLoss = loss / period;
  out[period] = rsiFromAverages(avgGain, avgLoss);

  for (let i = period + 1; i < values.length; i++) {
    const delta = values[i]! - values[i - 1]!;
    const g = delta > 0 ? delta : 0;
    const l = delta < 0 ? -delta : 0;
    avgGain = (avgGain * (period - 1) + g) / period;
    avgLoss = (avgLoss * (period - 1) + l) / period;
    out[i] = rsiFromAverages(avgGain, avgLoss);
  }
  return out;
}

function rsiFromAverages(avgGain: number, avgLoss: number) {
  if (avgLoss === 0) return avgGain === 0 ? 50 : 100;
  return 100 - 100 / (1 + avgGain / avgLoss);
}

export function indicatorSeries(
  closes: number[],
  def: IndicatorDef,
): (number | null)[] {
  if (def.method === "sma") return sma(closes, def.period);
  if (def.method === "ema") return ema(closes, def.period);
  return rsi(closes, def.period);
}

export function defaultIndicatorState(): Record<IndicatorId, boolean> {
  return Object.fromEntries(INDICATOR_DEFS.map((d) => [d.id, d.defaultOn])) as Record<
    IndicatorId,
    boolean
  >;
}
