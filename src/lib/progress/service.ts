import { getFullLesson } from "@/curriculum";
import {
  applyQuizResult,
  canAccessPractice,
  canAccessQuiz,
  completePractice,
  completedCount,
  createInitialDayProgress,
  isDayUnlocked,
  markTeachStep,
  resumeDay,
  unlockNextDay,
} from "./unlock";
import { readStore, updateStore } from "./local-store";
import type { DayProgress, MiguelStoreV1 } from "./types";

export function getProgressSnapshot(): MiguelStoreV1 {
  return readStore();
}

export function ensureDay(day: number): DayProgress {
  return updateStore((store) => {
    const key = String(day);
    if (!store.dayProgress[key]) {
      const progress = createInitialDayProgress(day);
      progress.status = isDayUnlocked(store, day) ? "available" : "locked";
      store = {
        ...store,
        dayProgress: { ...store.dayProgress, [key]: progress },
      };
    }
    return store;
  }).dayProgress[String(day)];
}

export function completeTeachStep(day: number, stepId: string) {
  const lesson = getFullLesson(day);
  if (!lesson) throw new Error("Lesson not available");
  return updateStore((store) => {
    if (!isDayUnlocked(store, day)) throw new Error("Day locked");
    const current = store.dayProgress[String(day)] ?? createInitialDayProgress(day);
    const next = markTeachStep(current, stepId, lesson);
    return {
      ...store,
      dayProgress: { ...store.dayProgress, [String(day)]: next },
      xp: store.xp + 2,
    };
  });
}

export function markPracticeComplete(day: number) {
  const lesson = getFullLesson(day);
  if (!lesson) throw new Error("Lesson not available");
  return updateStore((store) => {
    const current = store.dayProgress[String(day)] ?? createInitialDayProgress(day);
    if (!canAccessPractice(lesson, current)) throw new Error("Finish teaching steps first");
    const next = completePractice(current, lesson);
    return {
      ...store,
      dayProgress: { ...store.dayProgress, [String(day)]: next },
      xp: store.xp + 5,
    };
  });
}

export function submitQuiz(day: number, score: number, passed: boolean) {
  const lesson = getFullLesson(day);
  if (!lesson) throw new Error("Lesson not available");
  return updateStore((store) => {
    const current = store.dayProgress[String(day)] ?? createInitialDayProgress(day);
    if (!canAccessQuiz(lesson, current)) throw new Error("Complete practice before quiz");
    let nextStore: MiguelStoreV1 = {
      ...store,
      dayProgress: {
        ...store.dayProgress,
        [String(day)]: applyQuizResult(current, lesson, score, passed),
      },
      xp: store.xp + (passed ? 20 : 3),
    };
    if (passed) {
      nextStore = unlockNextDay(nextStore, day);
      const today = new Date().toISOString().slice(0, 10);
      const last = nextStore.streak.lastActiveDate;
      let current = nextStore.streak.current;
      if (last !== today) {
        current = last ? current + 1 : 1;
      }
      nextStore = {
        ...nextStore,
        streak: {
          current,
          longest: Math.max(nextStore.streak.longest, current),
          lastActiveDate: today,
        },
      };
    }
    return nextStore;
  });
}

export function getDashboardStats() {
  const store = readStore();
  return {
    completed: completedCount(store),
    resumeDay: resumeDay(store),
    xp: store.xp,
    streak: store.streak.current,
    profile: store.profile,
  };
}

export { canAccessPractice, canAccessQuiz, isDayUnlocked, resumeDay };
