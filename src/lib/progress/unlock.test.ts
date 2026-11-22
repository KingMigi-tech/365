import { describe, expect, it } from "vitest";
import { day01 } from "@/curriculum/days/day-01";
import { createDefaultStore } from "./local-store";
import {
  applyQuizResult,
  canAccessPractice,
  canAccessQuiz,
  completePractice,
  createInitialDayProgress,
  isDayUnlocked,
  markTeachStep,
  saveReflection,
  unlockNextDay,
} from "./unlock";

describe("progression gates", () => {
  it("unlocks day 1 by default and locks day 2", () => {
    const store = createDefaultStore();
    expect(isDayUnlocked(store, 1)).toBe(true);
    expect(isDayUnlocked(store, 2)).toBe(false);
  });

  it("blocks practice until all teach steps complete", () => {
    let progress = createInitialDayProgress(1);
    expect(canAccessPractice(day01, progress)).toBe(false);
    for (const step of day01.teach) {
      progress = markTeachStep(progress, step.id, day01);
    }
    expect(canAccessPractice(day01, progress)).toBe(true);
    expect(canAccessQuiz(day01, progress)).toBe(false);
    progress = completePractice(progress, day01);
    expect(canAccessQuiz(day01, progress)).toBe(true);
  });

  it("requires reflection after a passed quiz before unlocking the next day", () => {
    let store = createDefaultStore();
    let progress = createInitialDayProgress(1);
    for (const step of day01.teach) progress = markTeachStep(progress, step.id, day01);
    progress = completePractice(progress, day01);
    progress = applyQuizResult(progress, day01, 3, true);
    expect(progress.quizPassed).toBe(true);
    expect(progress.status).toBe("in_progress");
    progress = saveReflection(progress, "A stock is an ownership slice of a company.");
    expect(progress.status).toBe("completed");
    store = {
      ...store,
      dayProgress: { ...store.dayProgress, "1": progress },
    };
    store = unlockNextDay(store, 1);
    expect(store.dayProgress["2"]?.status).toBe("available");
  });
});
