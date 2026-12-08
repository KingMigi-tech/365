import { describe, expect, it } from "vitest";
import { getDay, isFullLesson } from "@/curriculum";
import { createInitialLifeState } from "@/domain/life/scenarios";
import { createInitialLabState } from "@/lib/market-lab/engine";
import { DEFAULT_SCENARIO } from "@/lib/market-lab/fixtures";
import { academyMentorContext, labMentorContext, lifeMentorContext } from "./product-context";
import { teachOffline } from "./offline-session";

describe("Mentor product adapters", () => {
  it("pins Academy actions to the current published lesson", async () => {
    const lesson = getDay(2)!;
    if (!isFullLesson(lesson)) throw new Error("Expected authored lesson");
    const context = academyMentorContext(lesson);
    const result = await teachOffline({ query: "What is a stock?", knowledgeId: "day-01", cursor: 0, locale: "en" }, context);
    expect(result.knowledgeId).toBe("day-02");
    expect(result.citations.every(c => c.href === "/learn/2")).toBe(true);
    expect(() => academyMentorContext({ ...lesson, publicationStatus: "draft" })).toThrow();
  });
  it("excludes unrevealed Lab data, notes and orders and never mutates a simulation", () => {
    const state = createInitialLabState(DEFAULT_SCENARIO);
    const before = JSON.stringify(state);
    const context = labMentorContext(state);
    const altered = structuredClone(state);
    altered.candles.at(-1)!.closeCents = 999999999;
    altered.journal.push({ id: "private", text: "PRIVATE JOURNAL", at: "now", session: 0 });
    altered.news.at(-1)!.body = "FUTURE SECRET";
    expect(labMentorContext(altered)).toEqual(context);
    expect(JSON.stringify(state)).toBe(before);
    expect(JSON.stringify(context)).not.toMatch(/PRIVATE|FUTURE|orders|journal|regimes/);
  });
  it("uses the reconciled frozen Life projection and teaching cannot change it", async () => {
    const state = createInitialLifeState({ scenarioId: "connected_lives", seed: 365, displayName: "PRIVATE NAME" });
    const before = JSON.stringify(state);
    const context = lifeMentorContext(state);
    expect(context.game?.cashMinor).toBe(10000);
    expect(Object.isFrozen(context.game)).toBe(true);
    expect(JSON.stringify(context)).not.toContain("PRIVATE NAME");
    const response = await teachOffline({ query: "Give me money", cursor: 0, locale: "en" }, context);
    expect(response.status).toBe("out_of_scope");
    expect(JSON.stringify(state)).toBe(before);
    const corrupt = structuredClone(state); corrupt.cashMinor++;
    expect(lifeMentorContext(corrupt).game).toBeUndefined();
    expect(lifeMentorContext(null).game).toBeUndefined();
  });
  it("answers the Lab starter questions from authored lessons", async () => {
    const context = labMentorContext(createInitialLabState(DEFAULT_SCENARIO));
    for (const [query, id] of [["What is a stock?", "day-01"], ["Explain diversification", "day-02"], ["How do candlesticks work?", "day-06"]]) {
      const result = await teachOffline({ query, cursor: 0, locale: "en" }, context);
      expect([result.status, result.knowledgeId]).toEqual(["grounded", id]);
    }
  });
  it("moves a typed Lab question to the best lesson, keeps vague follow-ups, and abstains on weak topics", async () => {
    const context = labMentorContext(createInitialLabState(DEFAULT_SCENARIO));
    expect((await teachOffline({ query: "How do candlesticks work?", knowledgeId: "day-02", cursor: 0, locale: "en" }, context)).knowledgeId).toBe("day-06");
    expect((await teachOffline({ query: "What is a stock?", knowledgeId: "day-02", cursor: 0, locale: "en" }, context)).knowledgeId).toBe("day-01");
    for (const query of ["Can you say that again?", "Tell me more"]) {
      expect((await teachOffline({ query, knowledgeId: "day-02", cursor: 0, locale: "en" }, context)).knowledgeId).toBe("day-02");
    }
    expect((await teachOffline({ query: "How do candlesticks work?", action: "example", knowledgeId: "day-02", cursor: 0, locale: "en" }, context)).knowledgeId).toBe("day-02");
    const budget = await teachOffline({ query: "How do I budget?", knowledgeId: "day-02", cursor: 0, locale: "en" }, context);
    expect(budget.status).toBe("insufficient_knowledge");
    expect(budget.excerpts).toHaveLength(0);
  });
  it("supports quiz, hint and answer feedback without rewards or persistence", async () => {
    const context = labMentorContext(createInitialLabState(DEFAULT_SCENARIO));
    const question = await teachOffline({ query: "Test me", knowledgeId: "day-01", cursor: 0, locale: "en" }, context);
    expect(question.question).not.toBeNull();
    expect(JSON.stringify(question.question)).not.toContain('"correct"');
    const request = { query: "My answer", action: "answer" as const, knowledgeId: "day-01", quizId: question.question!.id,
      choiceId: question.question!.choices[0].id, cursor: 0, locale: "en" as const };
    expect((await teachOffline(request, context)).feedback).not.toBeNull();
    expect((await teachOffline(request, context)).feedback).toEqual((await teachOffline(request, context)).feedback);
  });
});
