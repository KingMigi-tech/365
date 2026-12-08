import { describe, expect, it, vi } from "vitest";
import { createInitialLabState } from "@/lib/market-lab/engine";
import { DEFAULT_SCENARIO } from "@/lib/market-lab/fixtures";
import { LAB_STORE_KEY } from "@/lib/market-lab/scenario-store";
import { WORLD_STORE_KEY } from "@/domain/life/types";
import { teachOffline } from "../offline-session";
import { labMentorContext } from "../product-context";
import {
  MEMORY_CONSENT_VERSION,
  MEMORY_RELEVANCE_LIMIT,
  MEMORY_STORE_KEY,
  createConsentedLearnerMemory,
  createLearnerMemoryStore,
  createLocalMemoryPersistence,
  createShortTermContext,
  createTestMemoryStore,
  getBrowserMemoryStore,
  recordTeachingMemory,
  resetBrowserMemoryStoreForTests,
} from "./index";

describe("Mentor persistent memory (M9.1)", () => {
  it("keeps short-term chat separate from long-term structured records", () => {
    const shortTerm = createShortTermContext();
    const store = createTestMemoryStore();
    store.enableConsent();
    const subject = store.getEnvelope().subjectId;
    shortTerm.push({ question: "What is a stock?", knowledgeId: "day-01" });
    shortTerm.push({ question: "Test me", knowledgeId: "day-01" });
    expect(shortTerm.list()).toHaveLength(2);
    expect(store.listActive(subject)).toHaveLength(0);
    store.remember(subject, {
      kind: "goal", key: "goal.stocks", summary: "Understand stocks", confidence: 1,
      provenance: { source: "learner" }, expiresAt: null,
    });
    expect(store.listActive(subject)).toHaveLength(1);
    shortTerm.clear();
    expect(shortTerm.list()).toHaveLength(0);
    expect(store.listActive(subject)[0].summary).toBe("Understand stocks");
  });

  it("requires consent, isolates subjects, and recovers from persistence", () => {
    const persistence = {
      value: null as string | null,
      read() { return this.value; },
      write(next: string) { this.value = next; },
      clear() { this.value = null; },
    };
    const first = createLearnerMemoryStore(persistence);
    expect(() => first.remember(first.getEnvelope().subjectId, {
      kind: "preference", key: "preference.difficulty", summary: "beginner", confidence: 1,
      provenance: { source: "learner" },
    })).toThrow(/consent/i);

    first.enableConsent();
    const subject = first.getEnvelope().subjectId;
    first.remember(subject, {
      kind: "preference", key: "preference.difficulty", summary: "beginner", confidence: 1,
      provenance: { source: "learner" }, expiresAt: null,
    });

    const recovered = createLearnerMemoryStore(persistence);
    expect(recovered.getEnvelope().subjectId).toBe(subject);
    expect(recovered.listActive(subject)[0].summary).toBe("beginner");
    expect(() => recovered.listActive("other-subject-id-0001")).toThrow(/isolation/i);
    expect(() => recovered.remember("other-subject-id-0001", {
      kind: "goal", key: "goal.x", summary: "x", confidence: 1, provenance: { source: "learner" },
    })).toThrow(/isolation/i);
  });

  it("dedupes identical facts, supersedes contradictions, and supports learner corrections", () => {
    const store = createTestMemoryStore();
    store.enableConsent();
    const subject = store.getEnvelope().subjectId;
    const first = store.remember(subject, {
      kind: "preference", key: "preference.difficulty", summary: "beginner", confidence: 0.5,
      provenance: { source: "system" }, expiresAt: null,
    });
    const same = store.remember(subject, {
      kind: "preference", key: "preference.difficulty", summary: "beginner", confidence: 0.9,
      provenance: { source: "learner" }, expiresAt: null,
    });
    expect(same.id).toBe(first.id);
    expect(same.confidence).toBe(0.9);
    expect(same.version).toBe(2);

    const changed = store.remember(subject, {
      kind: "preference", key: "preference.difficulty", summary: "intermediate", confidence: 0.8,
      provenance: { source: "learner" }, expiresAt: null,
    });
    expect(changed.id).not.toBe(first.id);
    expect(store.listActive(subject)).toHaveLength(1);
    expect(store.listActive(subject)[0].summary).toBe("intermediate");
    expect(store.getEnvelope().records.find(record => record.id === first.id)?.supersededBy).toBe(changed.id);

    const corrected = store.correct(subject, changed.id, "beginner");
    expect(corrected.kind).toBe("correction");
    expect(corrected.summary).toBe("beginner");
    expect(store.listActive(subject)).toEqual([expect.objectContaining({ id: corrected.id, summary: "beginner" })]);
  });

  it("deletes individual memories, exports without deleted rows, and erases everything on revoke", async () => {
    const store = createTestMemoryStore();
    store.enableConsent();
    const subject = store.getEnvelope().subjectId;
    const goal = store.remember(subject, {
      kind: "goal", key: "goal.etfs", summary: "Learn ETFs", confidence: 1,
      provenance: { source: "learner" }, expiresAt: null,
    });
    store.remember(subject, {
      kind: "lesson", key: "lesson.day-02", summary: "Studied day-02", confidence: 0.7,
      provenance: { source: "system" },
    });
    store.delete(subject, goal.id);
    expect(store.listActive(subject)).toHaveLength(1);
    const exported = store.export(subject);
    expect(exported.records.map(record => record.id)).not.toContain(goal.id);
    expect(exported.records.every(record => !record.deletedAt)).toBe(true);
    expect(exported.consentVersion).toBe(MEMORY_CONSENT_VERSION);

    const adapter = createConsentedLearnerMemory(store);
    await adapter.revokeAndErase(subject);
    expect(store.getEnvelope().consent).toBeNull();
    expect(store.getEnvelope().records).toHaveLength(0);
  });

  it("retrieves only a bounded relevant subset, never the full database", () => {
    const store = createTestMemoryStore();
    store.enableConsent();
    const subject = store.getEnvelope().subjectId;
    for (let index = 0; index < 20; index += 1) {
      store.remember(subject, {
        kind: "question",
        key: `question.day-0${(index % 7) + 1}.${index}`,
        summary: index === 3 ? "Candlesticks open high low close" : `Unrelated note ${index} about budgeting taxes rent`,
        tags: index === 3 ? ["day-06", "candles"] : ["noise"],
        confidence: 0.7,
        provenance: { source: "conversation" },
      });
    }
    const relevant = store.retrieveRelevant(subject, "How do candlesticks work?");
    expect(relevant.length).toBeGreaterThan(0);
    expect(relevant.length).toBeLessThanOrEqual(MEMORY_RELEVANCE_LIMIT);
    expect(relevant.length).toBeLessThan(store.listActive(subject).length);
    expect(relevant.some(record => /candlestick|candle/i.test(record.summary))).toBe(true);
  });

  it("expires inactive evidence and renews on reuse", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
    const store = createTestMemoryStore();
    store.enableConsent();
    const subject = store.getEnvelope().subjectId;
    store.remember(subject, {
      kind: "misconception", key: "misconception.day-01.q1", summary: "Confused ownership with lending",
      confidence: 0.7, provenance: { source: "quiz" },
    });
    store.remember(subject, {
      kind: "preference", key: "preference.difficulty", summary: "beginner", confidence: 1,
      provenance: { source: "learner" }, expiresAt: null,
    });
    vi.setSystemTime(new Date("2026-05-01T00:00:00.000Z"));
    expect(store.purgeExpired()).toBe(1);
    expect(store.listActive(subject).map(record => record.kind)).toEqual(["preference"]);
    vi.useRealTimers();
  });

  it("records teaching outcomes and surfaces a relevant memory hint without dumping the store", async () => {
    const store = createTestMemoryStore();
    store.enableConsent();
    const subject = store.getEnvelope().subjectId;
    store.remember(subject, {
      kind: "misconception", key: "misconception.day-01.ownership", summary: "Confused stocks with lending",
      tags: ["day-01", "stock"], confidence: 0.9, provenance: { source: "quiz" },
    });
    const shortTerm = createShortTermContext();
    const context = labMentorContext(createInitialLabState(DEFAULT_SCENARIO));
    const reply = await teachOffline(
      { query: "What is a stock?", cursor: 0, locale: "en" },
      context,
      { memory: store, subjectId: subject, shortTerm },
    );
    expect(reply.status).toBe("grounded");
    expect(reply.limitations.some(text => text.startsWith("Remembered (relevant only):"))).toBe(true);
    expect(reply.limitations.join(" ")).toMatch(/Confused stocks with lending/);
    expect(store.listActive(subject).some(record => record.kind === "lesson" && record.key === "lesson.day-01")).toBe(true);
    expect(store.listActive(subject).some(record => record.kind === "question")).toBe(true);
    expect(shortTerm.list()).toHaveLength(1);

    const quiz = await teachOffline(
      { query: "Test me", action: "quiz", knowledgeId: "day-01", cursor: 0, locale: "en" },
      context,
      { memory: store, subjectId: subject, shortTerm },
    );
    const wrong = quiz.question!.choices.find(choice => choice.id)?.id;
    // Pick a choice; feedback path records mastery or misconception.
    const answered = await teachOffline(
      { query: "answer", action: "answer", knowledgeId: "day-01", quizId: quiz.question!.id, choiceId: wrong!, cursor: 0, locale: "en" },
      context,
      { memory: store, subjectId: subject, shortTerm },
    );
    expect(answered.feedback).not.toBeNull();
    const kinds = new Set(store.listActive(subject).map(record => record.kind));
    expect(kinds.has(answered.feedback!.correct ? "mastery" : "misconception")).toBe(true);
  });

  it("never writes Mentor memory into Academy, Lab or Life save keys", () => {
    const storage = new Map<string, string>();
    const fake: Storage = {
      get length() { return storage.size; },
      clear() { storage.clear(); },
      getItem(key) { return storage.get(key) ?? null; },
      key(index) { return [...storage.keys()][index] ?? null; },
      removeItem(key) { storage.delete(key); },
      setItem(key, value) { storage.set(key, value); },
    };
    storage.set("miguel365.v1", "academy-sentinel");
    storage.set(LAB_STORE_KEY, "lab-sentinel");
    storage.set(WORLD_STORE_KEY, "life-sentinel");

    resetBrowserMemoryStoreForTests();
    const store = createLearnerMemoryStore(createLocalMemoryPersistence(fake));
    store.enableConsent();
    store.remember(store.getEnvelope().subjectId, {
      kind: "goal", key: "goal.demo", summary: "Demo goal", confidence: 1,
      provenance: { source: "learner" }, expiresAt: null,
    });

    expect(fake.getItem("miguel365.v1")).toBe("academy-sentinel");
    expect(fake.getItem(LAB_STORE_KEY)).toBe("lab-sentinel");
    expect(fake.getItem(WORLD_STORE_KEY)).toBe("life-sentinel");
    expect(fake.getItem(MEMORY_STORE_KEY)).toContain("Demo goal");
    resetBrowserMemoryStoreForTests();
  });
});

describe("browser memory helper", () => {
  it("round-trips consent through a Storage-like backend for session recovery", () => {
    const storage = new Map<string, string>();
    const fake: Storage = {
      get length() { return storage.size; },
      clear() { storage.clear(); },
      getItem(key) { return storage.get(key) ?? null; },
      key(index) { return [...storage.keys()][index] ?? null; },
      removeItem(key) { storage.delete(key); },
      setItem(key, value) { storage.set(key, value); },
    };
    const store = createLearnerMemoryStore(createLocalMemoryPersistence(fake));
    store.enableConsent();
    const subject = store.getEnvelope().subjectId;
    store.remember(subject, {
      kind: "goal", key: "goal.charts", summary: "Read charts calmly", confidence: 1,
      provenance: { source: "learner" }, expiresAt: null,
    });
    const again = createLearnerMemoryStore(createLocalMemoryPersistence(fake));
    expect(again.getEnvelope().subjectId).toBe(subject);
    expect(again.listActive(subject)[0].summary).toBe("Read charts calmly");
  });

  it("recordTeachingMemory is a no-op without consent", () => {
    const store = createTestMemoryStore();
    const subject = store.getEnvelope().subjectId;
    recordTeachingMemory(store, subject, { query: "What is a stock?", cursor: 0, locale: "en" }, {
      status: "grounded", action: "explain", knowledgeId: "day-01", message: "ok", excerpts: [],
      citations: [], question: null, feedback: null, limitations: [], nextCursor: 1, gameContext: null,
      usage: { inputTokens: 0, outputTokens: 0, estimatedCostMicroUsd: 0 }, provider: "offline", fallback: false, latencyMs: 0,
    });
    expect(store.listActive(subject)).toHaveLength(0);
  });

  it("getBrowserMemoryStore is resettable for tests", () => {
    resetBrowserMemoryStoreForTests();
    expect(getBrowserMemoryStore).toBeTypeOf("function");
  });
});
