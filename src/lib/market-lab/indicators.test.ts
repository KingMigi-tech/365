import { describe, expect, it } from "vitest";
import { ema, INDICATOR_DEFS, indicatorSeries, rsi, sma } from "./indicators";

describe("market lab indicators", () => {
  it("computes SMA from the trailing window only", () => {
    expect(sma([1, 2, 3, 4, 5], 3)).toEqual([null, null, 2, 3, 4]);
  });

  it("seeds EMA with the SMA of the first window", () => {
    const values = [1, 2, 3, 4, 5];
    const out = ema(values, 3);
    expect(out[0]).toBeNull();
    expect(out[1]).toBeNull();
    expect(out[2]).toBeCloseTo(2);
    expect(out[3]).toBeCloseTo(3);
    expect(out[4]).toBeCloseTo(4);
  });

  it("returns RSI 100 for a strictly rising series after the warmup", () => {
    const closes = Array.from({ length: 20 }, (_, i) => 100 + i);
    const out = rsi(closes, 14);
    expect(out.slice(0, 14).every((v) => v == null)).toBe(true);
    expect(out[14]).toBe(100);
    expect(out[19]).toBe(100);
  });

  it("never uses values beyond the provided close series", () => {
    const revealed = [10, 11, 12, 11, 13, 14, 13, 15, 16, 15];
    const withFuture = [...revealed, 99, 120];
    const ma = sma(revealed, 3);
    const leaked = sma(withFuture, 3);
    expect(ma).toEqual(leaked.slice(0, revealed.length));
    expect(indicatorSeries(revealed, INDICATOR_DEFS[0]!).length).toBe(revealed.length);
  });

  it("keeps MA9 as the default teaching overlay", () => {
    expect(INDICATOR_DEFS.find((d) => d.id === "ma9")?.defaultOn).toBe(true);
    expect(INDICATOR_DEFS.map((d) => d.id)).toEqual(["ma9", "sma20", "ema12", "rsi14"]);
  });
});
