import type { QuizQuestion } from "@/curriculum/types";

export type QuizAnswerMap = Record<string, string>;

export function scoreQuiz(questions: QuizQuestion[], answers: QuizAnswerMap) {
  let correct = 0;
  const results = questions.map((q) => {
    const selected = answers[q.id];
    const choice = q.choices.find((c) => c.id === selected);
    const isCorrect = Boolean(choice?.correct);
    if (isCorrect) correct += 1;
    return {
      questionId: q.id,
      selected: selected ?? null,
      isCorrect,
      explanation: q.explanation,
    };
  });
  return {
    correct,
    total: questions.length,
    percent: questions.length === 0 ? 0 : Math.round((correct / questions.length) * 100),
    results,
  };
}

export function didPassQuiz(
  questions: QuizQuestion[],
  answers: QuizAnswerMap,
  passScore: number,
) {
  const { correct } = scoreQuiz(questions, answers);
  return correct >= passScore;
}
