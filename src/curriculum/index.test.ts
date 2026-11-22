import { describe, expect, it } from "vitest";
import { curriculumRegistry, getFullLesson, isFullLesson, listAvailableLessons } from "./index";

describe("curriculum registry", () => {
  it("contains 365 entries", () => {
    expect(curriculumRegistry).toHaveLength(365);
  });

  it("authors days 1-7 as full lessons", () => {
    expect(listAvailableLessons()).toHaveLength(7);
    for (let d = 1; d <= 7; d++) {
      expect(getFullLesson(d)).toBeTruthy();
    }
  });

  it("marks day 8 as coming soon draft", () => {
    const day8 = curriculumRegistry[7];
    expect(isFullLesson(day8)).toBe(false);
    expect(day8.status).toBe("coming_soon");
  });

  it("keeps Day 1–3 as concept_only without trade/chart practice modes", () => {
    for (const d of [1, 2, 3]) {
      const lesson = getFullLesson(d)!;
      expect(lesson.practiceMode).toBe("concept_only");
      expect(lesson.guidedPractice.every((p) => p.kind !== "label" || d >= 6)).toBe(true);
    }
  });

  it("Day 3 teaches price agreement with interactive price_match practice", () => {
    const lesson = getFullLesson(3)!;
    expect(lesson.title.toLowerCase()).toMatch(/buyers|sellers|price/);
    expect(lesson.guidedPractice.some((p) => p.kind === "price_match")).toBe(true);
    expect(lesson.teach.some((t) => /timeframe|1h|4h/i.test(t.title + t.body.join(" ")))).toBe(
      false,
    );
  });

  it("requires prerequisites and reflection in completion criteria", () => {
    const lesson = getFullLesson(3)!;
    expect(lesson.prerequisiteDayIds).toEqual([2]);
    expect(lesson.completionCriteria.some((c) => /reflection/i.test(c))).toBe(true);
  });
});
