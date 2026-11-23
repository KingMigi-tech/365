import type { DayLesson } from "@/curriculum/types";
import type { DayProgress, MiguelStoreV1 } from "./types";

const PLACEHOLDER_TS = "1970-01-01T00:00:00.000Z";

export function createInitialDayProgress(
  day: number,
  updatedAt: string = PLACEHOLDER_TS,
): DayProgress {
  return {
    day,
    status: day === 1 ? "available" : "locked",
    completedTeachSteps: [],
    practiceCompleted: false,
    quizScore: null,
    quizPassed: false,
    reflectionText: null,
    reflectionSaved: false,
    completedAt: null,
    updatedAt,
    xpAwarded: {},
  };
}

export function isDayUnlocked(store: MiguelStoreV1, day: number): boolean {
  if (day < 1 || day > 365) return false;
  if (day === 1) return true;
  const prev = store.dayProgress[String(day - 1)];
  return prev?.status === "completed";
}

export function canAccessPractice(lesson: DayLesson, progress: DayProgress): boolean {
  const required = lesson.teach.map((t) => t.id);
  return required.every((id) => progress.completedTeachSteps.includes(id));
}

export function canAccessQuiz(lesson: DayLesson, progress: DayProgress): boolean {
  return canAccessPractice(lesson, progress) && progress.practiceCompleted;
}

export function markTeachStep(
  progress: DayProgress,
  stepId: string,
  lesson: DayLesson,
): DayProgress {
  const exists = lesson.teach.some((t) => t.id === stepId);
  if (!exists) return progress;
  const completedTeachSteps = progress.completedTeachSteps.includes(stepId)
    ? progress.completedTeachSteps
    : [...progress.completedTeachSteps, stepId];
  return {
    ...progress,
    completedTeachSteps,
    status: progress.status === "locked" ? "available" : "in_progress",
    updatedAt: nowIso(),
  };
}

function nowIso() {
  return new Date().toISOString();
}

export function completePractice(progress: DayProgress, lesson: DayLesson): DayProgress {
  if (!canAccessPractice(lesson, progress)) return progress;
  return {
    ...progress,
    practiceCompleted: true,
    status: "in_progress",
    updatedAt: nowIso(),
  };
}

export function applyQuizResult(
  progress: DayProgress,
  lesson: DayLesson,
  score: number,
  passed: boolean,
): DayProgress {
  if (!canAccessQuiz(lesson, progress)) return progress;
  const now = nowIso();
  if (!passed) {
    return {
      ...progress,
      quizScore: score,
      quizPassed: false,
      status: "needs_review",
      updatedAt: now,
    };
  }
  return {
    ...progress,
    quizScore: score,
    quizPassed: true,
    status: "in_progress",
    updatedAt: now,
  };
}

export function saveReflection(progress: DayProgress, text: string): DayProgress {
  const trimmed = text.trim();
  if (!progress.quizPassed || trimmed.length < 12) return progress;
  const now = nowIso();
  return {
    ...progress,
    reflectionText: trimmed,
    reflectionSaved: true,
    status: "completed",
    completedAt: now,
    updatedAt: now,
  };
}

export function unlockNextDay(store: MiguelStoreV1, completedDay: number): MiguelStoreV1 {
  const next = completedDay + 1;
  if (next > 365) return store;
  const key = String(next);
  const existing = store.dayProgress[key] ?? createInitialDayProgress(next);
  if (existing.status === "locked") {
    store = {
      ...store,
      dayProgress: {
        ...store.dayProgress,
        [key]: { ...existing, status: "available", updatedAt: nowIso() },
      },
    };
  }
  return store;
}

export function resumeDay(store: MiguelStoreV1): number {
  for (let day = 1; day <= 365; day++) {
    const p = store.dayProgress[String(day)];
    if (!p) continue;
    if (p.status === "in_progress" || p.status === "needs_review" || p.status === "available") {
      return day;
    }
  }
  const completed = Object.values(store.dayProgress).filter((p) => p.status === "completed");
  if (completed.length === 0) return 1;
  const max = Math.max(...completed.map((p) => p.day));
  return Math.min(365, max + 1);
}

export function completedCount(store: MiguelStoreV1): number {
  return Object.values(store.dayProgress).filter((p) => p.status === "completed").length;
}
