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
  const missionTitle = lesson?.title ?? `Day ${resume} (draft upcoming)`;

  return (
    <div className="space-y-8">
      <section className="animate-fade-up relative overflow-hidden rounded-[2rem] border border-[var(--border)] bg-[var(--ink)] px-6 py-10 text-[var(--paper)] sm:px-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,color-mix(in_oklab,var(--lime)_35%,transparent),transparent_45%)]" />
        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--lime)]">
            Miguel 365
          </p>
          <h1 className="mt-3 max-w-2xl font-[family-name:var(--font-fraunces)] text-4xl leading-[1.05] sm:text-5xl">
            Learn. Understand. Practise. Improve.
          </h1>
          <p className="mt-4 max-w-xl text-[color-mix(in_oklab,var(--paper)_78%,transparent)]">
            A global beginner-first 365-day trading education platform. Concepts before practice.
            Virtual practice only — never real-money brokerage in this MVP.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href={`/learn/${resume}`}
              className="rounded-full bg-[var(--lime)] px-5 py-3 text-sm font-semibold text-[var(--lime-ink)]"
            >
              {completed > 0 ? "Continue mission" : "Start Day 1"}
            </Link>
            <Link
              href="/progress"
              className="rounded-full border border-[color-mix(in_oklab,white_24%,transparent)] px-5 py-3 text-sm"
            >
              Open journey map
            </Link>
          </div>
          <p className="mt-5 text-xs text-[color-mix(in_oklab,var(--paper)_55%,transparent)]">
            Guest mode: progress saves on this device. Clearing browser data can erase it. Cloud
            sync arrives after Supabase auth is configured and verified.
          </p>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--teal)]">
            Today&apos;s mission
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-fraunces)] text-2xl">
            Day {resume}/365 — {missionTitle}
          </h2>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">
            Module: Week {Math.ceil(resume / 7)} foundations. Next action: open the lesson and finish
            Learn → Practice → Quiz in one flow.
          </p>
          <Link
            href={`/learn/${resume}`}
            className="mt-5 inline-flex rounded-full bg-[var(--ink)] px-4 py-2 text-sm text-[var(--lime)]"
          >
            Open clear next action
          </Link>
        </div>
        <div className="flex items-center justify-between gap-4 rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Mission control</p>
            <p className="mt-2 text-sm">Completed days: {completed}</p>
            <p className="text-sm">XP: {store.xp}</p>
            <p className="text-sm">Study streak: {store.streak.current}</p>
            <p className="mt-3 text-xs text-[var(--success)]">Safe practice status: Education only</p>
          </div>
          <ProgressRing value={completed} max={365} label="days" />
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {[
          ["Integrated flow", "Lesson, practice, quiz, and journals in one app."],
          ["Prerequisites first", "No chart tasks before axes. No trades before readiness."],
          ["Honest release labels", "Built locally until deploy is verified."],
        ].map(([t, b]) => (
          <article
            key={t}
            className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4"
          >
            <h3 className="font-[family-name:var(--font-fraunces)] text-lg">{t}</h3>
            <p className="mt-2 text-sm text-[var(--ink-soft)]">{b}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
