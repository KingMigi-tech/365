import { describe, expect, it } from "vitest";
import { createTokenBudgetManager } from "./budget/manager";
import { createMeteredCache } from "./budget/cache";
import { createTestMemoryStore, createShortTermContext } from "./memory/service";
import { createKnowledgeCorpus, createPendingEducationDocument } from "./rag/corpus";
import { createResearchOrchestrator } from "./research/orchestrator";

describe("final remediation boundaries", () => {
  it.each([NaN, Infinity, -1, 0.5, Number.MAX_SAFE_INTEGER + 1])("refuses invalid reservation counts: %s", async value => {
    const manager = createTokenBudgetManager();
    for (const field of ["maxInputTokens", "maxOutputTokens", "embeddingTokens", "researchTokens"]) {
      const result = await manager.reserve({ requestId: field, feature: "live_teaching", maxInputTokens: 1, maxOutputTokens: 1, [field]: value });
      expect(result).toMatchObject({ ok: false, reason: "invalid" });
    }
    expect(manager.snapshot().reservedOutstanding).toBe(0);
  });

  it("never copies raw conversation text into a memory digest", () => {
    const context = createShortTermContext();
    context.push({ question: "I have 12345 in my bank. Help with stocks.", knowledgeId: "day-01" });
    expect(context.digest("day-01")).not.toContain("12345");
    expect(context.digest("day-01")).not.toContain("bank");
  });

  it("only consumes a real cache receipt once", async () => {
    const manager = createTokenBudgetManager();
    const cache = createMeteredCache<string>();
    cache.set("lesson", "answer");
    const cacheHit = cache.get("lesson")!;
    const input = { feature: "live_teaching" as const, avoidedInputTokens: 10, avoidedOutputTokens: 10, cacheHit };
    await manager.recordCacheHit(input);
    await manager.recordCacheHit(input);
    await manager.recordCacheHit({ ...input, cacheHit: { receipt: {} } });
    expect(manager.snapshot().cache.hits).toBe(1);
  });

  it("refuses credentials and personal amounts in explicit memories and corrections", () => {
    const memory = createTestMemoryStore();
    const { subjectId } = memory.enableConsent();
    const input = { kind: "goal" as const, key: "goal.learning", summary: "Learn diversification", confidence: 1, provenance: { source: "learner" as const } };
    const record = memory.remember(subjectId, input);
    for (const summary of ["My PIN is 9876", "My bank balance is 12345", "My password is private", "My salary is $5000"]) {
      expect(() => memory.remember(subjectId, { ...input, summary })).toThrow(/educational/);
      expect(() => memory.correct(subjectId, record.id, summary)).toThrow(/educational/);
    }
    expect(memory.listActive(subjectId)).toHaveLength(1);
  });

  it("binds approval to source metadata as well as body content", async () => {
    const corpus = createKnowledgeCorpus();
    corpus.ingest(createPendingEducationDocument({ id: "reviewed", title: "Savings", version: "1", text: "Savings are money set aside for future needs." }));
    const approved = corpus.approve("reviewed", "reviewer", corpus.getDocument("reviewed")!);
    corpus.ingest({ ...approved, source: { ...approved.source, href: "https://unreviewed.example/claim" } });
    expect(corpus.getDocument("reviewed")?.approval.status).toBe("pending");
    expect(await corpus.retrieve("Savings money future needs")).toEqual([]);
  });

  it("rejects approval of a revision changed after review", () => {
    const corpus = createKnowledgeCorpus();
    const reviewed = corpus.ingest(createPendingEducationDocument({ id: "stale", title: "Savings", version: "1", text: "Savings are money set aside." }));
    corpus.ingest({ ...reviewed, title: "Unreviewed replacement" });
    expect(() => corpus.approve("stale", "reviewer", reviewed)).toThrow(/changed/);
    expect(corpus.getDocument("stale")?.approval.status).toBe("pending");
  });

  it("does not trust an imported approval object", () => {
    const corpus = createKnowledgeCorpus();
    const pending = createPendingEducationDocument({ id: "imported", title: "Savings", version: "1", text: "Savings are money set aside." });
    const document = corpus.ingest({ ...pending, approval: { status: "approved", reviewer: "forged", reviewedAt: new Date().toISOString(), reason: null } });
    expect(document.approval.status).toBe("pending");
  });

  it("abstains on an official-looking search snippet without destination evidence", async () => {
    const runner = createResearchOrchestrator({
      provider: { id: "snippet-only", search: async () => [{ url: "https://www.sec.gov/rule", title: "Current rule", excerpt: "The current settlement rule requires one business day.", publishedAt: null }] },
      budget: createTokenBudgetManager({ researchEnabled: true }), enabled: true,
    });
    const answer = await runner.run({ question: "What is the current SEC settlement rule?", requestId: "snippet" });
    expect(answer.status).toBe("insufficient");
    expect(answer.citations).toEqual([]);
  });
});
