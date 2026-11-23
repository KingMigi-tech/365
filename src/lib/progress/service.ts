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
  saveReflection,
  unlockNextDay,
} from "./unlock";
import { readStore, updateStore } from "./local-store";
import { localDateString, nextStreak } from "./streak";
import type { DayProgress, DayXpAwardKey, MiguelStoreV1 } from "./types";

const XP_AMOUNTS: Record<DayXpAwardKey, number> = {
  teach: 2,
  practice: 5,
  quiz_pass: 12,
  quiz_fail: 3,
  reflect: 10,
};

function awardXpOnce(
  progress: DayProgress,
  key: DayXpAwardKey,
  currentXp: number,
): { progress: DayProgress; xp: number } {
  if (progress.xpAwarded?.[key]) {
    return { progress, xp: currentXp };
  }
  return {
    progress: {
      ...progress,
      xpAwarded: { ...progress.xpAwarded, [key]: true },
    },
    xp: currentXp + XP_AMOUNTS[key],
  };
}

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
    // Award teach XP once when all teach steps are done.
    const allTeachDone = lesson.teach.every((t) => next.completedTeachSteps.includes(t.id));
    let progress = next;
    let xp = store.xp;
    if (allTeachDone) {
      const awarded = awardXpOnce(progress, "teach", xp);
      progress = awarded.progress;
      xp = awarded.xp;
    }
    return {
      ...store,
      dayProgress: { ...store.dayProgress, [String(day)]: progress },
      xp,
    };
  });
}

export function markPracticeComplete(day: number) {
  const lesson = getFullLesson(day);
  if (!lesson) throw new Error("Lesson not available");
  return updateStore((store) => {
    const current = store.dayProgress[String(day)] ?? createInitialDayProgress(day);
    if (!canAccessPractice(lesson, current)) throw new Error("Finish teaching steps first");
    if (current.practiceCompleted) {
      return store;
    }
    const next = completePractice(current, lesson);
    const awarded = awardXpOnce(next, "practice", store.xp);
    return {
      ...store,
      dayProgress: { ...store.dayProgress, [String(day)]: awarded.progress },
      xp: awarded.xp,
    };
  });
}

export function submitQuiz(day: number, score: number, passed: boolean) {
  const lesson = getFullLesson(day);
  if (!lesson) throw new Error("Lesson not available");
  return updateStore((store) => {
    const current = store.dayProgress[String(day)] ?? createInitialDayProgress(day);
    if (!canAccessQuiz(lesson, current)) throw new Error("Complete practice before quiz");
    const next = applyQuizResult(current, lesson, score, passed);
    const key: DayXpAwardKey = passed ? "quiz_pass" : "quiz_fail";
    // Only award fail XP once; pass XP once. Retrying fail after fail does not farm XP.
    const awarded = awardXpOnce(next, key, store.xp);
    return {
      ...store,
      dayProgress: { ...store.dayProgress, [String(day)]: awarded.progress },
      xp: awarded.xp,
    };
  });
}

export function submitReflection(day: number, text: string) {
  const lesson = getFullLesson(day);
  if (!lesson) throw new Error("Lesson not available");
  return updateStore((store) => {
    const current = store.dayProgress[String(day)] ?? createInitialDayProgress(day);
    if (!current.quizPassed) throw new Error("Pass the quiz before reflecting");
    if (current.reflectionSaved && current.status === "completed") {
      return store;
    }
    const next = saveReflection(current, text);
    if (!next.reflectionSaved) {
      throw new Error("Write at least a short reflection (12+ characters)");
    }
    const awarded = awardXpOnce(next, "reflect", store.xp);
    let nextStore: MiguelStoreV1 = {
      ...store,
      dayProgress: { ...store.dayProgress, [String(day)]: awarded.progress },
      xp: awarded.xp,
      learningJournal: [
        ...store.learningJournal,
        {
          id: `auto_${day}_${Date.now().toString(36)}`,
          day,
          createdAt: new Date().toISOString(),
          understood: text.trim(),
          confused: "",
          helpedMost: "End-of-day reflection",
        },
      ],
    };
    nextStore = unlockNextDay(nextStore, day);
    const tz = nextStore.profile.timezone || "UTC";
    const todayLocal = localDateString(new Date(), tz);
    const streak = nextStreak({
      lastActiveDate: nextStore.streak.lastActiveDate,
      current: nextStore.streak.current,
      longest: nextStore.streak.longest,
      todayLocal,
      timeZone: tz,
    });
    return {
      ...nextStore,
      streak,
    };
  });
}

export function updateProfile(patch: {
  displayName?: string;
  challengeStartDate?: string;
  timezone?: string;
}) {
  return updateStore((store) => ({
    ...store,
    profile: { ...store.profile, ...patch },
  }));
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
