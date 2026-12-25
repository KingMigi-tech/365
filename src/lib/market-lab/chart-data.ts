import type { Candle } from "./types";

/** Fictional session clock — not an exchange calendar. */
export const SESSION_EPOCH_SEC = 1_704_067_200; // 2024-01-01 UTC

export function sessionTimeSec(session: number) {
  return SESSION_EPOCH_SEC + session * 86_400;
}

export function centsToPrice(cents: number) {
  return cents / 100;
}

export type ChartCandlePoint = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  label: string;
  session: number;
};

/**
 * Map visible fictional candles onto Lightweight Charts points.
 * Callers must pass only revealed candles — this helper does not add sessions.
 */
export function toChartPoints(candles: Candle[]): ChartCandlePoint[] {
  return candles.map((c) => ({
    time: sessionTimeSec(c.session),
    open: centsToPrice(c.openCents),
    high: centsToPrice(c.highCents),
    low: centsToPrice(c.lowCents),
    close: centsToPrice(c.closeCents),
    volume: c.volume,
    label: c.label,
    session: c.session,
  }));
}

export function labelForTime(points: ChartCandlePoint[], time: number) {
  return points.find((p) => p.time === time)?.label ?? "";
}
