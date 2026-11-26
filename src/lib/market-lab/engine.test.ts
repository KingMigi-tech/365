import { describe, expect, it } from "vitest";
import {
  aggregateCandles,
  askBidFromMid,
  createInitialLabState,
  feeForNotional,
  formingCandleFromPath,
  generateScenario,
  placeOrder,
  processPendingOrders,
  recordDecision,
  revealNextSession,
  structureForSession,
  visibleScenario,
} from "./engine";
import { learningScore, scoreDecision } from "./learning";
import { DEFAULT_SCENARIO } from "./fixtures";
import { ENGINE_VERSION } from "./types";

describe("market engine", () => {
  it("reproduces the same path for the same seed and engine version", () => {
    const a = generateScenario({ ...DEFAULT_SCENARIO, seed: 42 });
    const b = generateScenario({ ...DEFAULT_SCENARIO, seed: 42 });
    expect(a.meta.engineVersion).toBe(ENGINE_VERSION);
    expect(a.candles.map((c) => c.closeCents)).toEqual(b.candles.map((c) => c.closeCents));
    expect(a.news.map((n) => n.headline)).toEqual(b.news.map((n) => n.headline));
  });

  it("changes path when seed changes", () => {
    const a = generateScenario({ ...DEFAULT_SCENARIO, seed: 1 });
    const b = generateScenario({ ...DEFAULT_SCENARIO, seed: 2 });
    expect(a.candles.map((c) => c.closeCents)).not.toEqual(b.candles.map((c) => c.closeCents));
  });

  it("enforces OHLC invariants from the ordered path", () => {
    const { candles } = generateScenario({ ...DEFAULT_SCENARIO, seed: 99 }, 20);
    for (const c of candles) {
      expect(c.lowCents).toBeLessThanOrEqual(Math.min(c.openCents, c.closeCents));
      expect(Math.max(c.openCents, c.closeCents)).toBeLessThanOrEqual(c.highCents);
      expect(c.openCents).toBeGreaterThan(0);
      const pathPrices = c.path.map((p) => p.priceCents);
      expect(Math.min(...pathPrices)).toBe(c.lowCents);
      expect(Math.max(...pathPrices)).toBe(c.highCents);
      expect(pathPrices[0]).toBe(c.openCents);
      expect(pathPrices[pathPrices.length - 1]).toBe(c.closeCents);
    }
  });

  it("hides future candles and news from visibleScenario", () => {
    const state = createInitialLabState({ ...DEFAULT_SCENARIO, seed: 7 });
    const vis = visibleScenario(state);
    expect(vis.candles.every((c) => c.session <= state.revealedSession)).toBe(true);
    expect(vis.news.every((n) => n.session <= state.revealedSession)).toBe(true);
    expect(vis.candles).toHaveLength(state.revealedSession + 1);
  });

  it("does not change future prices when the learner waits or orders", () => {
    let state = createInitialLabState({ ...DEFAULT_SCENARIO, seed: 11 });
    const futureBefore = state.candles.map((c) => c.closeCents);
    state = recordDecision(state, "wait", "I want more information before acting.");
    state = revealNextSession(state);
    state = placeOrder(state, { side: "buy", type: "market", quantity: 1, reason: "test" });
    state = revealNextSession(state);
    expect(state.candles.map((c) => c.closeCents)).toEqual(futureBefore);
  });

  it("fills market orders only from the next session open quote", () => {
    let state = createInitialLabState({ ...DEFAULT_SCENARIO, seed: 21 });
    const entered = state.revealedSession;
    state = placeOrder(state, { side: "buy", type: "market", quantity: 2, reason: "guided buy" });
    // Same session processing must not fill.
    state = processPendingOrders(state, entered);
    expect(state.orders[0]?.status).toBe("pending");
    state = revealNextSession(state);
    expect(state.orders[0]?.status).toBe("filled");
    expect(state.orders[0]?.fillPriceCents).toBe(
      askBidFromMid(state.candles[entered + 1]!.openCents).askCents,
    );
    expect(state.portfolio.shares).toBe(2);
    expect(state.portfolio.cashCents).toBeLessThan(DEFAULT_SCENARIO.startingCashCents);
  });

  it("rejects unaffordable buys and oversells", () => {
    let state = createInitialLabState({ ...DEFAULT_SCENARIO, seed: 33 });
    state = placeOrder(state, { side: "buy", type: "market", quantity: 1_000_000 });
    state = revealNextSession(state);
    expect(state.orders[0]?.status).toBe("rejected");
    expect(state.orders[0]?.rejectReason).toMatch(/cash/i);

    state = placeOrder(state, { side: "sell", type: "market", quantity: 5 });
    state = revealNextSession(state);
    const sell = state.orders.find((o) => o.side === "sell");
    expect(sell?.status).toBe("rejected");
    expect(sell?.rejectReason).toMatch(/shorting|own/i);
  });

  it("respects buy limit vs ask", () => {
    let state = createInitialLabState({ ...DEFAULT_SCENARIO, seed: 44 });
    const nextOpen = state.candles[state.revealedSession + 1]!.openCents;
    const ask = askBidFromMid(nextOpen).askCents;
    state = placeOrder(state, {
      side: "buy",
      type: "limit",
      quantity: 1,
      limitPriceCents: ask - 500,
      reason: "too low",
    });
    state = revealNextSession(state);
    expect(state.orders[0]?.status).toBe("pending");
  });

  it("keeps cash nonnegative and fees integer cents", () => {
    expect(feeForNotional(10_000)).toBeGreaterThan(0);
    let state = createInitialLabState({ ...DEFAULT_SCENARIO, seed: 55 });
    state = placeOrder(state, { side: "buy", type: "market", quantity: 3 });
    state = revealNextSession(state);
    expect(state.portfolio.cashCents).toBeGreaterThanOrEqual(0);
    expect(Number.isInteger(state.portfolio.cashCents)).toBe(true);
  });
});

describe("market quality (engine 1.1)", () => {
  it("ties illustrative volume to range and absolute return", () => {
    const { candles } = generateScenario({ ...DEFAULT_SCENARIO, seed: 77 }, 30);
    const scored = candles.map((c, i) => {
      const prev = i > 0 ? candles[i - 1]!.closeCents : c.openCents;
      const range = (c.highCents - c.lowCents) / c.highCents;
      const ret = Math.abs(Math.log(c.closeCents / prev));
      return { volume: c.volume, stress: range + ret };
    });
    const quiet = [...scored].sort((a, b) => a.stress - b.stress).slice(0, 5);
    const loud = [...scored].sort((a, b) => b.stress - a.stress).slice(0, 5);
    const quietAvg = quiet.reduce((s, x) => s + x.volume, 0) / quiet.length;
    const loudAvg = loud.reduce((s, x) => s + x.volume, 0) / loud.length;
    expect(loudAvg).toBeGreaterThan(quietAvg);
  });

  it("produces varied candle ranges (not flat lines)", () => {
    const { candles } = generateScenario({ ...DEFAULT_SCENARIO, seed: 365001 }, 45);
    const ranges = candles.map((c) => c.highCents - c.lowCents);
    expect(Math.max(...ranges)).toBeGreaterThan(Math.min(...ranges) * 2);
    expect(new Set(candles.map((c) => c.closeCents)).size).toBeGreaterThan(20);
  });
});

describe("timeframe + structure", () => {
  it("forms a live candle from a path prefix without peeking ahead", () => {
    const { candles } = generateScenario({ ...DEFAULT_SCENARIO, seed: 55 }, 5);
    const full = candles[2]!;
    const mid = formingCandleFromPath(full, 5);
    expect(mid.path).toHaveLength(6);
    expect(mid.openCents).toBe(full.path[0]!.priceCents);
    expect(mid.closeCents).toBe(full.path[5]!.priceCents);
    expect(mid.highCents).toBe(Math.max(...full.path.slice(0, 6).map((p) => p.priceCents)));
    expect(mid.lowCents).toBe(Math.min(...full.path.slice(0, 6).map((p) => p.priceCents)));
    expect(mid.highCents).toBeLessThanOrEqual(full.highCents);
    expect(mid.lowCents).toBeGreaterThanOrEqual(full.lowCents);
    const done = formingCandleFromPath(full, full.path.length - 1);
    expect(done.closeCents).toBe(full.closeCents);
    expect(done.highCents).toBe(full.highCents);
  });

  it("aggregates weekly bars from the same session path", () => {
    const { candles } = generateScenario({ ...DEFAULT_SCENARIO, seed: 11 }, 10);
    const weekly = aggregateCandles(candles, 5);
    expect(weekly).toHaveLength(2);
    expect(weekly[0]!.openCents).toBe(candles[0]!.openCents);
    expect(weekly[0]!.closeCents).toBe(candles[4]!.closeCents);
    expect(weekly[0]!.highCents).toBe(Math.max(...candles.slice(0, 5).map((c) => c.highCents)));
    expect(weekly[0]!.lowCents).toBe(Math.min(...candles.slice(0, 5).map((c) => c.lowCents)));
    expect(weekly[0]!.volume).toBe(candles.slice(0, 5).reduce((s, c) => s + c.volume, 0));
  });

  it("labels structure without looking ahead", () => {
    const { candles } = generateScenario({ ...DEFAULT_SCENARIO, seed: 22 }, 8);
    const s = structureForSession(candles.slice(0, 3), 2);
    expect(s.summary.length).toBeGreaterThan(10);
    for (const tag of s.tags) {
      expect([
        "higher_high",
        "higher_low",
        "lower_high",
        "lower_low",
        "inside_bar",
        "gap_up",
        "gap_down",
      ]).toContain(tag);
    }
  });
});

describe("learning engine", () => {
  it("scores Wait with reasoning competitively (no trade-count reward)", () => {
    const waitScore = scoreDecision({
      kind: "wait",
      reasonLength: 50,
      conceptOk: true,
      followedRiskRule: true,
      reflectionLength: 40,
    });
    const buyScore = scoreDecision({
      kind: "plan_buy",
      reasonLength: 50,
      conceptOk: true,
      followedRiskRule: true,
      reflectionLength: 40,
    });
    expect(waitScore).toBeGreaterThanOrEqual(buyScore);
  });

  it("uses illustrative weight mix", () => {
    expect(learningScore({ conceptAccuracy: 1, riskAdherence: 1, reasoning: 1, reflection: 1 })).toBeCloseTo(1);
  });
});
