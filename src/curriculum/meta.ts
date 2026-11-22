import type { DayLesson, PracticeMode } from "./types";

type LessonInput = Omit<
  DayLesson,
  | "id"
  | "dayNumber"
  | "slug"
  | "moduleId"
  | "level"
  | "readingTimeMinutes"
  | "learningObjectives"
  | "prerequisiteDayIds"
  | "reflectionPrompts"
  | "practiceMode"
  | "completionCriteria"
  | "version"
  | "publicationStatus"
> & {
  learningGoals: string[];
  practiceMode?: PracticeMode;
  reflectionPrompts?: string[];
  unlocksLab?: DayLesson["unlocksLab"];
  requiresJournalOnComplete?: boolean;
};

export function defineLesson(input: LessonInput): DayLesson {
  const day = input.day;
  const practiceMode = input.practiceMode ?? (day <= 3 ? "concept_only" : day <= 6 ? "chart_reading" : "concept_only");
  return {
    ...input,
    id: `day-${String(day).padStart(2, "0")}`,
    dayNumber: day,
    slug: `day-${day}`,
    moduleId: day <= 7 ? "foundations-week-1" : "month-1",
    level: day <= 3 ? "foundation" : day <= 6 ? "charts" : "foundation",
    readingTimeMinutes: Math.max(8, Math.round(input.estimatedMinutes * 0.35)),
    learningObjectives: input.learningGoals,
    prerequisiteDayIds: day === 1 ? [] : [day - 1],
    reflectionPrompts: input.reflectionPrompts ?? [
      input.evidencePrompt,
      "What still feels unclear, and why?",
    ],
    practiceMode,
    completionCriteria: [
      "All teach steps marked understood",
      "Guided practice completed",
      `Quiz score ≥ ${input.quizPassScore}`,
      "Reflection saved",
    ],
    version: "1.1.0",
    publicationStatus: "published",
    unlocksLab: input.unlocksLab ?? null,
  };
}
