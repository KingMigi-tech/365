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
});
