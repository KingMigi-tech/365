"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { DayLesson } from "@/curriculum/types";
import {
  canAccessPractice,
  canAccessQuiz,
  completeTeachStep,
  markPracticeComplete,
  submitQuiz,
} from "@/lib/progress/service";
import { createInitialDayProgress, isDayUnlocked } from "@/lib/progress/unlock";
import { useMiguelStore } from "@/lib/progress/use-store";
import { DayHeader } from "./DayHeader";
import { GateBanner } from "./GateBanner";
import { PracticePanel } from "./PracticePanel";
import { QuizCard } from "./QuizCard";
import { TeachBlock } from "./TeachBlock";

type Phase = "teach" | "practice" | "quiz" | "done";

function derivePhase(lesson: DayLesson, progress: ReturnType<typeof createInitialDayProgress>): Phase {
  if (progress.status === "completed") return "done";
  if (canAccessQuiz(lesson, progress)) return "quiz";
  if (canAccessPractice(lesson, progress)) return "practice";
  return "teach";
}

function deriveTeachIndex(lesson: DayLesson, progress: ReturnType<typeof createInitialDayProgress>) {
  if (progress.status === "completed") return lesson.teach.length - 1;
  const idx = lesson.teach.findIndex((t) => !progress.completedTeachSteps.includes(t.id));
  if (idx === -1) return Math.max(0, lesson.teach.length - 1);
  return idx;
}

export function DayLessonClient({ lesson }: { lesson: DayLesson }) {
  const store = useMiguelStore();
  const progress = useMemo(() => {
    const existing = store.dayProgress[String(lesson.day)];
    if (existing) return existing;
    const p = createInitialDayProgress(lesson.day);
    p.status = isDayUnlocked(store, lesson.day) ? "available" : "locked";
    return p;
  }, [store, lesson.day]);

  const [phaseOverride, setPhaseOverride] = useState<Phase | null>(null);
  const [teachOverride, setTeachOverride] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const derivedPhase = derivePhase(lesson, progress);
  const phase = phaseOverride ?? derivedPhase;
  const teachIndex = teachOverride ?? deriveTeachIndex(lesson, progress);

  const stepCount = lesson.teach.length + 2;
  const stepIndex =
    phase === "teach"
      ? teachIndex + 1
      : phase === "practice"
        ? lesson.teach.length + 1
        : phase === "quiz"
          ? lesson.teach.length + 2
          : stepCount;

  const stepLabel = useMemo(() => {
    if (phase === "teach") return "Learn";
    if (phase === "practice") return "Guided practice";
    if (phase === "quiz") return "Self-test";
    return "Complete";
  }, [phase]);

  if (progress.status === "locked") {
    return (
      <GateBanner
        title="Day locked"
        body="Complete the previous day quiz before unlocking this lesson. Prerequisites before practice — always."
      />
    );
  }

  return (
    <div>
      <DayHeader
        day={lesson.day}
        title={lesson.title}
        subtitle={lesson.subtitle}
        stepLabel={stepLabel}
        stepIndex={stepIndex}
        stepCount={stepCount}
      />

      <ul className="mb-6 flex flex-wrap gap-2">
        {lesson.learningGoals.map((g) => (
          <li
            key={g}
            className="rounded-full border border-[var(--border)] bg-[var(--paper-elevated)] px-3 py-1 text-xs text-[var(--ink-soft)]"
          >
            {g}
          </li>
        ))}
      </ul>

      {error ? (
        <p className="mb-4 rounded-xl bg-[color-mix(in_oklab,var(--danger)_14%,transparent)] px-3 py-2 text-sm">
          {error}
        </p>
      ) : null}

      {phase === "teach" ? (
        <div className="space-y-4">
          <TeachBlock
            step={lesson.teach[teachIndex]}
            completed={progress.completedTeachSteps.includes(lesson.teach[teachIndex].id)}
            onComplete={() => {
              try {
                const nextStore = completeTeachStep(lesson.day, lesson.teach[teachIndex].id);
                const next = nextStore.dayProgress[String(lesson.day)];
                if (teachIndex < lesson.teach.length - 1) {
                  setTeachOverride(teachIndex + 1);
                } else if (canAccessPractice(lesson, next)) {
                  setPhaseOverride("practice");
                  setTeachOverride(null);
                }
                setError(null);
              } catch (e) {
                setError(e instanceof Error ? e.message : "Could not save step");
              }
            }}
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={teachIndex === 0}
              className="rounded-full border border-[var(--border)] px-4 py-2 text-sm disabled:opacity-40"
              onClick={() => setTeachOverride(Math.max(0, teachIndex - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              disabled={teachIndex >= lesson.teach.length - 1}
              className="rounded-full border border-[var(--border)] px-4 py-2 text-sm disabled:opacity-40"
              onClick={() => setTeachOverride(Math.min(lesson.teach.length - 1, teachIndex + 1))}
            >
              Next concept
            </button>
            {canAccessPractice(lesson, progress) ? (
              <button
                type="button"
                className="rounded-full bg-[var(--ink)] px-4 py-2 text-sm text-[var(--lime)]"
                onClick={() => {
                  setPhaseOverride("practice");
                  setTeachOverride(null);
                }}
              >
                Continue to practice
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {phase === "practice" ? (
        canAccessPractice(lesson, progress) ? (
          <PracticePanel
            items={lesson.guidedPractice}
            completed={progress.practiceCompleted}
            onComplete={() => {
              try {
                markPracticeComplete(lesson.day);
                setPhaseOverride("quiz");
                setError(null);
              } catch (e) {
                setError(e instanceof Error ? e.message : "Practice gated");
              }
            }}
          />
        ) : (
          <GateBanner
            title="Practice locked"
            body="Finish every teaching step before guided practice. We never assign tasks before prerequisites."
          />
        )
      ) : null}

      {phase === "quiz" ? (
        canAccessQuiz(lesson, progress) ? (
          <QuizCard
            questions={lesson.quiz}
            passScore={lesson.quizPassScore}
            onSubmit={(score, passed) => {
              try {
                submitQuiz(lesson.day, score, passed);
                if (passed) setPhaseOverride("done");
                setError(null);
              } catch (e) {
                setError(e instanceof Error ? e.message : "Quiz gated");
              }
            }}
          />
        ) : (
          <GateBanner title="Quiz locked" body="Complete guided practice first." />
        )
      ) : null}

      {phase === "done" ? (
        <div className="animate-fade-up rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-6">
          <h2 className="font-[family-name:var(--font-fraunces)] text-2xl">Day {lesson.day} complete</h2>
          <p className="mt-2 text-[var(--ink-soft)]">{lesson.evidencePrompt}</p>
          <p className="mt-4 text-sm">Progress saved on this device (guest local storage).</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/journal"
              className="rounded-full bg-[var(--lime)] px-4 py-2 text-sm font-semibold text-[var(--lime-ink)]"
            >
              Write learning journal
            </Link>
            {lesson.requiresJournalOnComplete ? (
              <Link
                href="/feedback"
                className="rounded-full border border-[var(--border)] px-4 py-2 text-sm"
              >
                Log product discovery
              </Link>
            ) : null}
            {lesson.day < 365 ? (
              <Link
                href={`/learn/${lesson.day + 1}`}
                className="rounded-full bg-[var(--ink)] px-4 py-2 text-sm text-[var(--lime)]"
              >
                Next day
              </Link>
            ) : null}
            <Link href="/progress" className="rounded-full px-4 py-2 text-sm text-[var(--teal)]">
              View journey map
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
