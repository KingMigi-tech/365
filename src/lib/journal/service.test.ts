import { beforeEach, describe, expect, it, vi } from "vitest";

const memory = new Map<string, string>();

vi.stubGlobal("localStorage", {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => {
    memory.set(k, v);
  },
  removeItem: (k: string) => {
    memory.delete(k);
  },
  clear: () => memory.clear(),
});

vi.stubGlobal("window", { localStorage: globalThis.localStorage });

describe("journal separation", () => {
  beforeEach(async () => {
    memory.clear();
    const { resetStoreCache } = await import("@/lib/progress/local-store");
    resetStoreCache();
  });

  it("stores learning and product feedback separately", async () => {
    const { addLearningJournalEntry, addProductFeedbackEntry, listLearningJournal, listProductFeedback } =
      await import("./service");
    addLearningJournalEntry({
      day: 1,
      understood: "stocks are ownership",
      confused: "nothing major",
      helpedMost: "compare exercise",
    });
    addProductFeedbackEntry({
      day: 1,
      observedFriction: "button label unclear",
      proposedSolution: "rename CTA",
    });
    expect(listLearningJournal()).toHaveLength(1);
    const feedback = listProductFeedback();
    expect(feedback.length).toBeGreaterThanOrEqual(1);
    expect(feedback.some((e) => e.observedFriction === "button label unclear")).toBe(true);
    expect(feedback[0]?.findingCode).toMatch(/^D-\d+/);
  });
});
