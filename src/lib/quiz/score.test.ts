import { describe, expect, it } from "vitest";
import { day01 } from "@/curriculum/days/day-01";
import { didPassQuiz, scoreQuiz } from "./score";

describe("scoreQuiz", () => {
  it("scores correct answers", () => {
    const answers = {
      "d1-q1": "b",
      "d1-q2": "a",
      "d1-q3": "b",
    };
    const result = scoreQuiz(day01.quiz, answers);
    expect(result.correct).toBe(3);
    expect(didPassQuiz(day01.quiz, answers, day01.quizPassScore)).toBe(true);
  });

  it("fails when below pass mark", () => {
    const answers = {
      "d1-q1": "a",
      "d1-q2": "b",
      "d1-q3": "a",
    };
    expect(didPassQuiz(day01.quiz, answers, day01.quizPassScore)).toBe(false);
  });
});
