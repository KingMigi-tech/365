import { createMeteredCache } from "./cache";
import { describe, expect, it } from "vitest";
import {
  compressConversation,
  compressKnowledgeExcerpts,
  compressMemoryHints,
  createTokenBudgetManager,
  selectModelForOperation,
} from "./index";

describe("M9.5 token budget manager", () => {
  it("treats the stated 9M allocation as unverified by default", () => {
    const manager = createTokenBudgetManager();
    const snap = manager.snapshot();
    expect(snap.config.statedAllocationTokens).toBe(9_000_000);
    expect(snap.config.providerQuotaStatus).toBe("unverified");
    expect(snap.config.providerQuotaNote).toMatch(/not an unverified flat 9M|Confirm with GET/i);
    expect(snap.config.emergencyReserveTokens).toBe(450_000);
    expect(snap.config.hardCapTokens).toBe(8_550_000);
  });

  it("reserves atomically, warns at thresholds, and refuses exhausted allocation", async () => {
    const manager = createTokenBudgetManager({
      statedAllocationTokens: 10_000,
      emergencyReserveFraction: 0.05,
      hardCapFraction: 0.95,
      warningFractions: [0.7, 0.85, 0.95],
      freeModelAllowanceWeight: 1,
      rateLimitPerMinute: 100,
    });

    const first = await manager.reserve({
      requestId: "r1",
      feature: "live_teaching",
      conversationId: "c1",
      maxInputTokens: 7000,
      maxOutputTokens: 0,
    });
    expect(first.ok).toBe(true);
    if (!first.ok) throw new Error("expected reserve");
    expect(first.warningLevel).toBe("watch");
    await manager.commit(first.reservationId, { inputTokens: 7000, outputTokens: 0 });

    const second = await manager.reserve({
      requestId: "r2",
      feature: "live_teaching",
      conversationId: "c1",
      maxInputTokens: 1600,
      maxOutputTokens: 0,
    });
    expect(second.ok).toBe(true);
    if (!second.ok) throw new Error("expected reserve");
    expect(["high", "critical"]).toContain(second.warningLevel);
    await manager.commit(second.reservationId, { inputTokens: 1600, outputTokens: 0 });

    const blocked = await manager.reserve({
      requestId: "r3",
      feature: "live_teaching",
      maxInputTokens: 2000,
      maxOutputTokens: 0,
    });
    expect(blocked.ok).toBe(false);
    if (blocked.ok) throw new Error("expected block");
    expect(["exhausted", "emergency_reserve"]).toContain(blocked.reason);
  });

  it("rate-limits concurrent bursts and serializes reservations", async () => {
    const manager = createTokenBudgetManager({
      statedAllocationTokens: 1_000_000,
      rateLimitPerMinute: 3,
      freeModelAllowanceWeight: 1,
    });
    const results = await Promise.all(
      Array.from({ length: 8 }, (_, index) => manager.reserve({
        requestId: `burst-${index}`,
        feature: "live_teaching",
        maxInputTokens: 10,
        maxOutputTokens: 10,
      })),
    );
    expect(results.filter(result => result.ok)).toHaveLength(3);
    expect(results.filter(result => !result.ok && result.reason === "rate_limit")).toHaveLength(5);
  });

  it("does not release budget after commit and charges the reserved floor on low actual usage", async () => {
    const manager = createTokenBudgetManager({
      statedAllocationTokens: 100_000,
      freeModelAllowanceWeight: 3,
      rateLimitPerMinute: 50,
    });
    const reserved = await manager.reserve({
      requestId: "retry-1",
      feature: "live_teaching",
      maxInputTokens: 100,
      maxOutputTokens: 50,
    });
    expect(reserved.ok).toBe(true);
    if (!reserved.ok) throw new Error("expected reserve");
    // Simulate a retry-safe definite cancel before dispatch.
    await manager.release(reserved.reservationId);
    expect(manager.snapshot().reservedOutstanding).toBe(0);

    const again = await manager.reserve({
      requestId: "retry-2",
      feature: "live_teaching",
      conversationId: "conv-a",
      maxInputTokens: 100,
      maxOutputTokens: 50,
    });
    expect(again.ok).toBe(true);
    if (!again.ok) throw new Error("expected reserve");
    // Ambiguous/partial completion: charge at least the reserved weighted units.
    await manager.commit(again.reservationId, { inputTokens: 1, outputTokens: 1 });
    const snap = manager.snapshot();
    expect(snap.cumulative.weightedAllowanceUnits).toBe(again.weightedReserved);
    expect(snap.byConversation[0]?.conversationId).toBe("conv-a");
  });

  it("tracks embeddings, cache avoidance, and refuses research spend before M9.4", async () => {
    const manager = createTokenBudgetManager({ freeModelAllowanceWeight: 1, rateLimitPerMinute: 20 });
    const embed = await manager.reserve({
      requestId: "embed-1",
      feature: "embedding",
      maxInputTokens: 0,
      maxOutputTokens: 0,
      embeddingTokens: 128,
    });
    expect(embed.ok).toBe(true);
    if (!embed.ok) throw new Error("expected embed");
    await manager.commit(embed.reservationId, { inputTokens: 0, outputTokens: 0, embeddingTokens: 128 });

    const cache = createMeteredCache<string>();
    cache.set("answer", "cached teaching answer");
    await manager.recordCacheHit({
      cacheHit: cache.get("answer"),
      feature: "live_teaching",
      avoidedInputTokens: 500,
      avoidedOutputTokens: 100,
    });
    await manager.recordOfflineTeaching();

    const research = await manager.reserve({
      requestId: "research-1",
      feature: "research",
      maxInputTokens: 100,
      maxOutputTokens: 100,
      researchTokens: 100,
    });
    expect(research.ok).toBe(false);

    const snap = manager.snapshot();
    expect(snap.byFeature.embedding.embeddingTokens).toBe(128);
    expect(snap.cache.hits).toBe(1);
    expect(snap.cache.avoidedWeightedUnits).toBe(600);
    expect(snap.byFeature.research.researchTokens).toBe(0);
  });

  it("refuses further reserves once the hard allocation is exhausted", async () => {
    const manager = createTokenBudgetManager({
      statedAllocationTokens: 1_000,
      hardCapFraction: 0.95,
      emergencyReserveFraction: 0.05,
      freeModelAllowanceWeight: 1,
      rateLimitPerMinute: 50,
    });
    // Reserve up to the hard cap edge (95% of 1000) without entering the emergency 5%.
    const fill = await manager.reserve({
      requestId: "fill",
      feature: "live_teaching",
      maxInputTokens: 950,
      maxOutputTokens: 0,
    });
    expect(fill.ok).toBe(true);
    if (!fill.ok) throw new Error("expected fill");
    await manager.commit(fill.reservationId, { inputTokens: 950, outputTokens: 0 });
    expect(manager.warningLevel()).toBe("exhausted");
    const denied = await manager.reserve({
      requestId: "after-exhaust",
      feature: "live_teaching",
      maxInputTokens: 1,
      maxOutputTokens: 0,
    });
    expect(denied.ok).toBe(false);
    if (denied.ok) throw new Error("expected denial");
    expect(["exhausted", "emergency_reserve"]).toContain(denied.reason);
  });

  it("exposes a MentorQuota adapter without secrets", async () => {
    const manager = createTokenBudgetManager({
      statedAllocationTokens: 1000,
      freeModelAllowanceWeight: 1,
      hardCapFraction: 0.95,
      emergencyReserveFraction: 0.05,
      rateLimitPerMinute: 10,
    });
    const quota = manager.asMentorQuota();
    expect(await quota.reserve({
      subject: "learner-1",
      requestId: "q1",
      maxInputTokens: 100,
      maxOutputTokens: 50,
    })).toBe(true);
    expect(await quota.reserve({
      subject: "learner-1",
      requestId: "q2",
      maxInputTokens: 10_000,
      maxOutputTokens: 10_000,
    })).toBe(false);
    const json = JSON.stringify(manager.snapshot());
    expect(json).not.toMatch(/sk-[a-z0-9]|api[_-]?key\s*[:=]|Bearer /i);
    expect(json).not.toContain("process.env");
  });
});

describe("M9.5 compression and model routing", () => {
  it("compresses conversations, knowledge and memory instead of sending full corpora", () => {
    const conversation = compressConversation(
      Array.from({ length: 20 }, (_, index) => ({ role: index % 2 ? "assistant" as const : "user" as const, text: `Turn ${index} ${"word ".repeat(80)}` })),
      { maxTurns: 4, maxCharsPerTurn: 40, maxTotalChars: 120 },
    );
    expect(conversation.turns.length).toBeLessThanOrEqual(4);
    expect(conversation.droppedTurns).toBeGreaterThan(0);
    expect(conversation.turns.every(turn => turn.text.length <= 40)).toBe(true);

    const knowledge = compressKnowledgeExcerpts(
      Array.from({ length: 10 }, (_, index) => ({ id: `p${index}`, text: "Passage text ".repeat(100) })),
      { maxExcerpts: 3, maxChars: 200 },
    );
    expect(knowledge.excerpts.length).toBeLessThanOrEqual(3);
    expect(knowledge.excerpts.reduce((sum, item) => sum + item.text.length, 0)).toBeLessThanOrEqual(200);

    const memory = compressMemoryHints(
      Array.from({ length: 20 }, (_, index) => `Memory fact ${index} about diversification and risk`),
      { maxItems: 5, maxChars: 120 },
    );
    expect(memory.hints.length).toBeLessThanOrEqual(5);
    expect(memory.omitted).toBeGreaterThan(0);
  });

  it("routes simple operations to the smaller model and gates research on researchEnabled", () => {
    const config = {
      simpleModelId: "free/deepseek-v4.1-flash",
      complexModelId: "free/deepseek-v4-pro-0813",
      researchEnabled: false,
    };
    expect(selectModelForOperation("source_selection", config)).toMatchObject({
      modelId: "free/deepseek-v4.1-flash",
      allowed: true,
    });
    expect(selectModelForOperation("research", config).allowed).toBe(false);
    expect(selectModelForOperation("research", { ...config, researchEnabled: true }).allowed).toBe(true);
  });
});
