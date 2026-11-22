/**
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { day01 } from "@/curriculum/days/day-01";
import { markPracticeComplete, submitQuiz } from "./service";
import { createDefaultStore, resetStoreCache, writeStore } from "./local-store";
import { createInitialDayProgress } from "./unlock";

describe("idempotent XP awards", () => {
  beforeEach(() => {
    localStorage.clear();
    resetStoreCache();
    writeStore(createDefaultStore());
  });
  afterEach(() => {
    localStorage.clear();
    resetStoreCache();
  });

  it("does not re-award practice XP", () => {
    let store = createDefaultStore();
    const p = createInitialDayProgress(1);
    p.completedTeachSteps = day01.teach.map((t) => t.id);
    p.status = "in_progress";
    store = { ...store, dayProgress: { "1": p }, xp: 0 };
    writeStore(store);

    markPracticeComplete(1);
    const afterFirst = Number(
      JSON.parse(localStorage.getItem("miguel365.v1")!).xp,
    );
    markPracticeComplete(1);
    const afterSecond = Number(
      JSON.parse(localStorage.getItem("miguel365.v1")!).xp,
    );
    expect(afterSecond).toBe(afterFirst);
  });

  it("awards quiz fail XP once across retries", () => {
    let store = createDefaultStore();
    const p = createInitialDayProgress(1);
    p.completedTeachSteps = day01.teach.map((t) => t.id);
    p.practiceCompleted = true;
    store = { ...store, dayProgress: { "1": p }, xp: 0 };
    writeStore(store);

    submitQuiz(1, 0, false);
    const xp1 = JSON.parse(localStorage.getItem("miguel365.v1")!).xp;
    submitQuiz(1, 0, false);
    const xp2 = JSON.parse(localStorage.getItem("miguel365.v1")!).xp;
    expect(xp2).toBe(xp1);
  });
});
