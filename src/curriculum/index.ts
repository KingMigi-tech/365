import { day01 } from "./days/day-01";
import { day02 } from "./days/day-02";
import { day03 } from "./days/day-03";
import { day04 } from "./days/day-04";
import { day05 } from "./days/day-05";
import { day06 } from "./days/day-06";
import { day07 } from "./days/day-07";
import { MONTH1_TITLES, MONTH_THEMES } from "./days/month1-titles";
import type { CurriculumEntry, DayLesson, DayPlaceholder } from "./types";
import { isFullLesson } from "./types";

const FULL_LESSONS: DayLesson[] = [
  day01,
  day02,
  day03,
  day04,
  day05,
  day06,
  day07,
];

function monthForDay(day: number): number {
  return Math.min(12, Math.ceil(day / 30));
}

function placeholderTitle(day: number): string {
  if (MONTH1_TITLES[day]) return MONTH1_TITLES[day];
  const month = monthForDay(day);
  return `Day ${day} — ${MONTH_THEMES[month]} (draft)`;
}

function buildRegistry(): CurriculumEntry[] {
  const byDay = new Map<number, CurriculumEntry>();
  for (const lesson of FULL_LESSONS) {
    byDay.set(lesson.day, lesson);
  }
  for (let day = 1; day <= 365; day++) {
    if (byDay.has(day)) continue;
    const entry: DayPlaceholder = {
      day,
      title: placeholderTitle(day),
      status: "coming_soon",
      monthHint: MONTH_THEMES[monthForDay(day)],
      publicationStatus: "draft",
    };
    byDay.set(day, entry);
  }
  return Array.from({ length: 365 }, (_, i) => byDay.get(i + 1)!);
}

export const curriculumRegistry: CurriculumEntry[] = buildRegistry();

export function getDay(day: number): CurriculumEntry | undefined {
  if (day < 1 || day > 365) return undefined;
  return curriculumRegistry[day - 1];
}

export function getFullLesson(day: number): DayLesson | undefined {
  const entry = getDay(day);
  if (!entry || !isFullLesson(entry)) return undefined;
  return entry;
}

export function listAvailableLessons(): DayLesson[] {
  return curriculumRegistry.filter(isFullLesson);
}

export function listWeek(week: number): CurriculumEntry[] {
  const start = (week - 1) * 7 + 1;
  return curriculumRegistry.slice(start - 1, start - 1 + 7);
}

export { isFullLesson, MONTH1_TITLES, MONTH_THEMES };
