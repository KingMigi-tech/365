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
  const questionsKey = questions.map((q) => q.id).join("|");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [attempt, setAttempt] = useState(1);
  const result = submitted ? scoreQuiz(questions, answers) : null;
  const passed = result ? result.correct >= passScore : false;

  function retry() {
    setAnswers({});
    setSubmitted(false);
    setAttempt((a) => a + 1);
  }

  return (
    <div className="space-y-4 animate-fade-up">
      {submitted && result ? (
        <div
          className={cn(
            "rounded-2xl border px-4 py-3 text-sm",
            passed
              ? "border-[var(--success)] bg-[color-mix(in_oklab,var(--success)_12%,transparent)]"
              : "border-[var(--warn)] bg-[color-mix(in_oklab,var(--warn)_12%,transparent)]",
          )}
          role="status"
        >
          <p className="font-semibold">
            Score {result.correct}/{result.total} · Pass mark {passScore} · Attempt {attempt}
          </p>
          <p className="mt-1 text-[var(--ink-soft)]">
            {passed
              ? "Checkpoint passed — continue to reflection."
              : "Needs review — read the explanations, then retry in place. Progress is not erased."}
          </p>
        </div>
      ) : null}

      {questions.map((q, idx) => (
        <fieldset
          key={`${questionsKey}:${q.id}`}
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
                    name={`${questionsKey}-${q.id}-${attempt}`}
                    value={c.id}
                    checked={selected}
                    disabled={submitted && passed}
                    onChange={() => {
                      if (submitted && !passed) return;
                      setAnswers((a) => ({ ...a, [q.id]: c.id }));
                    }}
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
            const ok = didPassQuiz(questions, answers, passScore);
            setSubmitted(true);
            onSubmit(scored.correct, ok);
          }}
          className="inline-flex min-h-11 items-center rounded-full bg-[var(--lime)] px-5 text-sm font-semibold text-[var(--lime-ink)] disabled:opacity-50"
        >
          Submit quiz
        </button>
      ) : !passed ? (
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={retry}
            className="inline-flex min-h-11 items-center rounded-full bg-[var(--lime)] px-5 text-sm font-semibold text-[var(--lime-ink)]"
          >
            Review / Retry quiz
          </button>
          <p className="self-center text-xs text-[var(--ink-soft)]">
            Explanations stay visible above until you retry.
          </p>
        </div>
      ) : null}
    </div>
  );
}
