"use client";

import Link from "next/link";
import { getFullLesson } from "@/curriculum";
import { completedCount, resumeDay } from "@/lib/progress/unlock";
import { useMiguelStore } from "@/lib/progress/use-store";
import { ProgressRing } from "./ProgressRing";

export function HomeDashboard() {
  const store = useMiguelStore();
  const resume = resumeDay(store);
  const completed = completedCount(store);
  const lesson = getFullLesson(resume);
  const missionTitle = lesson?.title ?? `Day ${resume} (planned — not authored yet)`;
  const minutes = lesson?.estimatedMinutes ?? 30;

  return (
    <div className="space-y-8">
      <section
        aria-labelledby="today-heading"
        className="animate-fade-up rounded-[2rem] border border-[var(--border)] bg-[var(--paper-elevated)] p-6 sm:p-8"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--teal)]">
          Today
        </p>
        <h1
          id="today-heading"
          className="mt-2 font-[family-name:var(--font-fraunces)] text-3xl leading-tight text-[var(--ink)] sm:text-4xl"
        >
          Day {resume}/365 — {missionTitle}
        </h1>
        <p className="mt-3 max-w-2xl text-[var(--ink-soft)]">
          One clear next action: explain → try → check understanding → reflect. Approximate time{" "}
          <strong className="text-[var(--ink)]">~{minutes} minutes</strong>. Paper trading stays
          optional until safety lessons are mastered.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href={`/learn/${resume}`}
            className="on-lime inline-flex min-h-11 items-center rounded-full bg-[var(--lime)] px-5 text-sm font-semibold text-[var(--lime-ink)]"
          >
            {completed > 0 ? "Continue today’s lesson" : "Start Day 1"}
          </Link>
          <Link
            href="/world"
            className="inline-flex min-h-11 items-center rounded-full border border-[var(--border)] bg-[var(--paper)] px-5 text-sm font-medium text-[var(--ink)]"
          >
            Enter Life
          </Link>
          <Link
            href="/lab"
            className="inline-flex min-h-11 items-center rounded-full border border-[var(--border)] px-5 text-sm text-[var(--ink)]"
          >
            Market Lab
          </Link>
        </div>
        <p className="mt-4 text-xs text-[var(--ink-soft)]">
          Guest mode: saved on this device only. Use Settings → Export backup before clearing
          browser data. Cross-device sync needs authenticated Supabase (not enabled yet).
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
            Previous mastery
          </p>
          <p className="mt-2 text-sm text-[var(--ink)]">
            {completed === 0
              ? "No days completed yet — begin with what a stock is."
              : `${completed} day${completed === 1 ? "" : "s"} completed. Replay finished lessons from Academy.`}
          </p>
          <p className="mt-3 text-sm text-[var(--ink-soft)]">
            Learning goal: understand money in life context; charts and trading unlock after
            foundations.
          </p>
          <Link
            href="/progress"
            className="btn-secondary mt-5 inline-flex min-h-11 items-center rounded-full px-5 text-sm font-semibold"
          >
            Open Academy map
          </Link>
        </div>
        <div className="flex items-center justify-between gap-4 rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">My progress</p>
            <p className="mt-2 text-sm">Knowledge days completed: {completed}</p>
            <p className="text-sm">Study XP: {store.xp}</p>
            <p className="text-sm">Learning streak: {store.streak.current} (study, not profit)</p>
            <p className="mt-3 text-xs text-[var(--success)]">Safe practice: education only</p>
          </div>
          <ProgressRing value={completed} max={365} label="days" />
        </div>
      </section>

      <section className="panel-inverse rounded-3xl border border-[var(--border)] px-6 py-8">
        <h2 className="font-[family-name:var(--font-fraunces)] text-2xl text-[var(--on-inverse)]">
          The Journey
        </h2>
        <p className="mt-2 max-w-xl text-[color-mix(in_oklab,var(--on-inverse)_82%,transparent)]">
          Live a life. Make decisions. Understand money. Work, budgets, business, taxes, and Market
          Lab — fictional balances only. No earnings claims, no forced trades for streaks.
        </p>
      </section>
    </div>
  );
}
