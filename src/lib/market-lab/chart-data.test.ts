import { describe, expect, it } from "vitest";
import { createInitialLabState, generateScenario, visibleScenario } from "./engine";
import { DEFAULT_SCENARIO } from "./fixtures";
import { SESSION_EPOCH_SEC, sessionTimeSec, toChartPoints } from "./chart-data";

describe("chart data mapping", () => {
  it("maps only the candles it is given and keeps OHLC in dollars", () => {
    const { candles } = generateScenario({ ...DEFAULT_SCENARIO, seed: 42 }, 8);
    const points = toChartPoints(candles.slice(0, 3));
    expect(points).toHaveLength(3);
    expect(points[0]?.open).toBe(candles[0]!.openCents / 100);
    expect(points[2]?.close).toBe(candles[2]!.closeCents / 100);
    expect(points.map((p) => p.session)).toEqual([0, 1, 2]);
  });

  it("does not invent sessions beyond the visible scenario", () => {
    const state = createInitialLabState({ ...DEFAULT_SCENARIO, seed: 7 });
    const vis = visibleScenario(state);
    const points = toChartPoints(vis.candles);
    expect(points).toHaveLength(state.revealedSession + 1);
    expect(points.every((p) => p.session <= state.revealedSession)).toBe(true);
    expect(points.at(-1)?.time).toBe(sessionTimeSec(state.revealedSession));
    expect(points[0]?.time).toBe(SESSION_EPOCH_SEC);
  });

  it("keeps weekly bars on unique increasing times", () => {
    const { candles } = generateScenario({ ...DEFAULT_SCENARIO, seed: 3 }, 10);
    const weekly = [
      { ...candles[0]!, session: 0, label: "W1" },
      { ...candles[5]!, session: 5, label: "W2" },
    ];
    const points = toChartPoints(weekly);
    expect(points[1]!.time).toBeGreaterThan(points[0]!.time);
  });
});
