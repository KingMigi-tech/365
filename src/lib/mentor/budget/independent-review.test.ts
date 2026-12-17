import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { createTokenBudgetManager } from "./manager";
import { createBrowserTeachingHandler, type BrowserTeachingDependencies } from "../browser.server";

const options = { statedAllocationTokens: 10_000, freeModelAllowanceWeight: 1, rateLimitPerMinute: 100 };
const input = (requestId: string, maxInputTokens = 1000) => ({ requestId, feature: "live_teaching" as const, maxInputTokens, maxOutputTokens: 100 });

// In-process gates are remediations on this branch. Shared multi-isolate hard cap
// still requires a Durable Object (M9.8/M9.9) — documented below, not a silent pass.
describe("independent token accounting review", () => {
  it("serializes a 1000-request stress burst under one process cap", async () => {
    const manager = createTokenBudgetManager(options);
    const results = await Promise.all(Array.from({ length: 1000 }, (_, i) => manager.reserve(input(`stress-${i}`))));
    const accepted = results.filter(r => r.ok);
    expect(accepted).toHaveLength(8);
    expect(manager.snapshot().reservedOutstanding).toBe(8800);
    expect(manager.snapshot().remainingUnderHardCap).toBe(700);
  });
  it("deduplicates the same request ID while open and after commit, and allows an explicit release retry", async () => {
    const manager = createTokenBudgetManager(options);
    const first = await manager.reserve(input("same")); if (!first.ok) throw Error("reserve");
    expect(await manager.reserve(input("same"))).toMatchObject({ ok: false, reason: "duplicate" });
    await manager.commit(first.reservationId, { inputTokens: 20, outputTokens: 10 });
    expect(await manager.reserve(input("same"))).toMatchObject({ ok: false, reason: "duplicate" });
    const retry = await manager.reserve(input("retry")); if (!retry.ok) throw Error("retry");
    await manager.release(retry.reservationId);
    expect((await manager.reserve(input("retry"))).ok).toBe(true);
  });
  it("documents that separate process managers do not share a hard cap without a Durable Object", async () => {
    const a = createTokenBudgetManager(options), b = createTokenBudgetManager(options);
    const results = await Promise.all([a.reserve(input("a", 8000)), b.reserve(input("b", 8000))]);
    // Process-local ledgers each admit the reservation. A shared Worker-wide cap is M9.8/M9.9 work.
    expect(results.filter(r => r.ok)).toHaveLength(2);
    expect(a.snapshot().reservedOutstanding + b.snapshot().reservedOutstanding).toBeGreaterThan(a.hardCapTokens);
  });
  it("records actual usage from a mocked browser provider response", async () => {
    const manager = createTokenBudgetManager({ ...options, statedAllocationTokens: 100_000 });
    const generate = vi.fn<BrowserTeachingDependencies["provider"]["generate"]>().mockResolvedValue({
      answer: { explanation: "A share represents company ownership.", followUpQuestion: "What is ownership?", sourceIds: ["d1-t1"] },
      usage: { inputTokens: 120, outputTokens: 20 },
    });
    const deps: BrowserTeachingDependencies = { enabled: true, origin: "https://test.local", authenticate: async () => ({ id: "alice" }), authorize: async () => true,
      quota: manager.asMentorQuota(), provider: { generate }, validateOutput: async () => true };
    const request = () => new Request("https://test.local/api/mentor/inference", { method: "POST", headers: { origin: "https://test.local", "content-type": "application/json" }, body: JSON.stringify({ lessonId: "day-01", question: "What is a stock?" }) });
    await createBrowserTeachingHandler(async () => deps)(request());
    expect(generate).toHaveBeenCalledTimes(1);
    expect(manager.snapshot().cumulative.inputTokens).toBe(120);
    expect(manager.snapshot().cumulative.outputTokens).toBe(20);
  });
  it("does not let malformed or missing usage produce an unbounded or falsely exact reconciliation", async () => {
    const manager = createTokenBudgetManager(options);
    const r = await manager.reserve(input("missing")); if (!r.ok) throw Error("reserve");
    await manager.commit(r.reservationId, { inputTokens: 0, outputTokens: 0 });
    expect(manager.snapshot().cumulative.weightedAllowanceUnits).toBe(1100);
    expect(manager.snapshot().cumulative.inputTokens).toBe(0);
    const r2 = await manager.reserve(input("invalid")); if (!r2.ok) throw Error("reserve");
    await expect(manager.commit(r2.reservationId, { inputTokens: -10, outputTokens: 0 })).rejects.toThrow();
  });
  it("does not release ambiguous streamed work after cancellation", async () => {
    const manager = createTokenBudgetManager(options);
    const r = await manager.reserve(input("stream")); if (!r.ok) throw Error("reserve");
    await manager.commit(r.reservationId, { inputTokens: 200, outputTokens: 15 });
    expect(manager.snapshot().cumulative.weightedAllowanceUnits).toBe(1100);
    await expect(manager.release(r.reservationId)).rejects.toThrow();
  });
  it("cache avoidance metrics require an actual cache hit and cannot inflate without one", async () => {
    const manager = createTokenBudgetManager(options);
    await manager.recordCacheHit({ feature: "live_teaching", avoidedInputTokens: 500, avoidedOutputTokens: 50 });
    expect(manager.snapshot().cache.hits).toBe(0);
  });
  it("records above-reservation actual usage honestly and fail-closes further reserves", async () => {
    const manager = createTokenBudgetManager(options);
    const r = await manager.reserve(input("underestimated", 100)); if (!r.ok) throw Error("reserve");
    await manager.commit(r.reservationId, { inputTokens: 12_000, outputTokens: 100 });
    // Do not clamp reported spend to hide overage; block new work once the hard cap is breached.
    expect(manager.snapshot().cumulative.weightedAllowanceUnits).toBeGreaterThan(manager.hardCapTokens);
    expect(manager.warningLevel()).toBe("exhausted");
    expect((await manager.reserve(input("after-overrun", 100))).ok).toBe(false);
  });
  it("does not silently reset outstanding daily reservations at UTC midnight", async () => {
    let time = Date.parse("2026-12-08T23:59:59Z");
    const manager = createTokenBudgetManager({ ...options, dailyTokenCap: 1500 }, () => time);
    const r = await manager.reserve(input("day-one")); if (!r.ok) throw Error("reserve");
    time += 2000;
    const second = await manager.reserve(input("day-two"));
    expect(second.ok).toBe(true);
    await manager.commit(r.reservationId, { inputTokens: 10, outputTokens: 5 });
    expect(manager.snapshot().daily.weightedAllowanceUnits + manager.snapshot().reservedOutstanding).toBeLessThanOrEqual(1500);
  });
});
