"use client";

import { useState } from "react";
import type { QuizQuestion } from "@/curriculum/types";
import { didPassQuiz, scoreQuiz } from "@/lib/quiz/score";
import { cn } from "@/lib/cn";

export function QuizCard({
  questions,
  passScore,
  onSubmit,
}: {
  questions: QuizQuestion[];
  passScore: number;
  onSubmit: (score: number, passed: boolean) => void;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const result = submitted ? scoreQuiz(questions, answers) : null;

  return (
    <div className="space-y-4 animate-fade-up">
      {questions.map((q, idx) => (
        <fieldset
          key={q.id}
          className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4 sm:p-5"
        >
          <legend className="px-1 text-sm font-semibold text-[var(--ink)]">
            {idx + 1}. {q.prompt}
          </legend>
          <div className="mt-3 space-y-2">
            {q.choices.map((c) => {
              const selected = answers[q.id] === c.id;
              const show = submitted;
              const correct = c.correct;
              return (
                <label
                  key={c.id}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-2xl border px-3 py-2.5 text-sm",
                    selected
                      ? "border-[var(--teal)] bg-[color-mix(in_oklab,var(--teal)_12%,transparent)]"
                      : "border-[var(--border)]",
                    show && correct && "border-[var(--success)]",
                    show && selected && !correct && "border-[var(--danger)]",
                  )}
                >
                  <input
                    type="radio"
                    name={q.id}
                    value={c.id}
                    checked={selected}
                    disabled={submitted}
                    onChange={() => setAnswers((a) => ({ ...a, [q.id]: c.id }))}
                    className="mt-1"
                  />
                  <span>{c.text}</span>
                </label>
              );
            })}
          </div>
          {submitted ? (
            <p className="mt-3 text-sm text-[var(--ink-soft)]">{q.explanation}</p>
          ) : null}
        </fieldset>
      ))}
      {!submitted ? (
        <button
          type="button"
          disabled={Object.keys(answers).length < questions.length}
          onClick={() => {
            const scored = scoreQuiz(questions, answers);
            const passed = didPassQuiz(questions, answers, passScore);
            setSubmitted(true);
            onSubmit(scored.correct, passed);
          }}
          className="inline-flex min-h-11 items-center rounded-full bg-[var(--lime)] px-5 text-sm font-semibold text-[var(--lime-ink)] disabled:opacity-50"
        >
          Submit quiz
        </button>
      ) : (
        <p className="rounded-2xl bg-[var(--paper-elevated)] px-4 py-3 text-sm">
          Score {result?.correct}/{result?.total}. Pass mark {passScore}.{" "}
          {result && result.correct >= passScore
            ? "Checkpoint passed."
            : "Needs review — retry after revisiting weak concepts."}
        </p>
      )}
    </div>
  );
}
