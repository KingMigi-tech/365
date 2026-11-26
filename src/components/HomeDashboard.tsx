"use client";

import Image from "next/image";
import Link from "next/link";
import { getFullLesson } from "@/curriculum";
import { useWorldStore } from "@/domain/life/use-world-store";
import { completedCount, resumeDay } from "@/lib/progress/unlock";
import { useMiguelStore } from "@/lib/progress/use-store";

const ART = {
  opening: "/journey-art/scenes/a01-room-rent-worry.jpg",
  phone: "/journey-art/scenes/a01-evening-phone-v2.jpg",
  food: "/journey-art/scenes/a01-evening-food-v2.jpg",
} as const;

const previewScenes = [
  { id: "phone", image: ART.phone, label: "Stay connected", note: "A line to the outside" },
  { id: "food", image: ART.food, label: "Get through tonight", note: "Something on the table" },
  { id: "opening", image: ART.opening, label: "Face tomorrow", note: "The room remembers" },
] as const;

export function HomeDashboard() {
  const progress = useMiguelStore();
  const life = useWorldStore();
  const day = resumeDay(progress);
  const completed = completedCount(progress);
  const lesson = getFullLesson(day);
  const lessonTitle = lesson?.title ?? `Day ${day} is coming soon`;
  const minutes = lesson?.estimatedMinutes ?? 30;

  const isA01 =
    life?.world.scenarioId === "connected_lives" &&
    life.narrative.activeStoryId === "A01" &&
    !life.player.completedStories.includes("A01");

  const alreadyFinishedA01 =
    life?.world.scenarioId === "connected_lives" &&
    life.player.completedStories.includes("A01");

  const storyHref = alreadyFinishedA01 ? "/world/records" : "/world";

  const storyAction = alreadyFinishedA01
    ? "Continue your life"
    : isA01
      ? "Resume Episode 01"
      : "Play Episode 01";

  const storyStatus = life
    ? `Your ${
        life.world.scenarioId === "connected_lives"
          ? "Connected Lives"
          : life.world.scenarioId === "new_professional"
            ? "New Professional"
            : "$10 Start"
      } save is preserved on this device.`
    : "Your choices shape what comes next.";

  return (
    <div className="space-y-7 pb-8 sm:space-y-9">
      <section
        aria-labelledby="home-hero-title"
        className="group relative isolate min-h-[545px] overflow-hidden rounded-[1.75rem] border border-[var(--border)] bg-[#070d13] text-white shadow-[0_28px_90px_rgba(0,0,0,.22)] sm:min-h-[590px]"
      >
        <Image
          src={ART.opening}
          alt="The protagonist in a modest apartment at night"
          fill
          priority
          sizes="(max-width: 1280px) 100vw, 1152px"
          className="object-cover object-[57%_center] transition-transform duration-[1800ms] ease-out group-hover:scale-[1.035] motion-reduce:transform-none"
        />

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(90deg,rgba(3,9,16,.94)_0%,rgba(3,9,16,.76)_36%,rgba(3,9,16,.19)_77%),linear-gradient(0deg,rgba(3,9,16,.95),transparent_45%)]"
        />

        <div className="relative z-10 flex min-h-[545px] flex-col justify-between p-6 sm:min-h-[590px] sm:p-10 lg:p-12">
          <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] font-semibold uppercase tracking-[.19em] text-[#ead6b9]">
            <span className="rounded-full border border-white/25 bg-black/25 px-4 py-2">
              The Journey Original
            </span>
            <span className="rounded-full border border-white/25 bg-black/25 px-4 py-2">
              Season 01 · Episode 01
            </span>
          </div>

          <div className="max-w-[610px] space-y-5">
            <p className="text-sm font-semibold uppercase tracking-[.19em] text-[#d6d3bf]">
              Your story begins here
            </p>

            <h1
              id="home-hero-title"
              className="font-[family-name:var(--font-fraunces)] text-[clamp(3rem,6.5vw,5.8rem)] leading-[1.02] tracking-[-.035em] text-[#fcf7ef]"
            >
              The Last
              <br />
              Hundred
            </h1>

            <p className="max-w-md text-base leading-relaxed text-[#e1e0dc] sm:text-lg">
              One hundred dollars. Rent due in three days. A phone running out of credit. Every
              decision changes tomorrow.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href={storyHref}
                className="on-lime inline-flex min-h-12 items-center justify-center rounded-full bg-[var(--lime)] px-6 text-sm font-bold text-[var(--lime-ink)] transition hover:brightness-110"
              >
                {storyAction}
                <span aria-hidden="true" className="ml-3 text-lg">
                  →
                </span>
              </Link>

              <Link
                href="/world/records"
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/45 bg-black/20 px-6 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/15"
              >
                Saved lives & records
              </Link>
            </div>

            <p className="text-xs leading-relaxed text-[#c9d0d3]">
              {storyStatus} Fictional money. Real decisions.
            </p>
          </div>
        </div>
      </section>

      <section
        className="grid gap-4 lg:grid-cols-[1.2fr_.8fr]"
        aria-label="Continue learning and practicing"
      >
        <article className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-[.17em] text-[var(--teal)]">
              Academy · Today&apos;s learning
            </span>
            <span className="text-xs font-semibold text-[var(--ink-soft)]">Day {day} / 365</span>
          </div>

          <h2 className="mt-4 font-[family-name:var(--font-fraunces)] text-2xl leading-tight text-[var(--ink)] sm:text-3xl">
            {lessonTitle}
          </h2>

          <p className="mt-3 max-w-lg text-sm leading-relaxed text-[var(--ink-soft)]">
            A focused lesson, hands-on practice and a knowledge check. About {minutes} minutes.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <Link
              href={lesson ? `/learn/${day}` : "/progress"}
              className="inline-flex min-h-11 items-center rounded-full bg-[var(--teal-deep)] px-5 text-sm font-semibold text-white"
            >
              {lesson
                ? completed > 0
                  ? "Continue learning"
                  : "Start today's lesson"
                : "Explore Academy"}
              <span aria-hidden="true" className="ml-2">
                →
              </span>
            </Link>

            <Link href="/progress" className="text-sm font-medium text-[var(--teal)] hover:underline">
              All lessons
            </Link>
          </div>

          <div
            className="mt-7 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]"
            role="progressbar"
            aria-label="Academy days completed"
            aria-valuemin={0}
            aria-valuemax={365}
            aria-valuenow={completed}
          >
            <div
              className="h-full rounded-full bg-[var(--lime)]"
              style={{
                width: `${Math.min(100, Math.max(0, (completed / 365) * 100))}%`,
              }}
            />
          </div>
        </article>

        <article className="flex flex-col overflow-hidden rounded-3xl border border-[var(--border)] bg-[#101e2a] p-6 text-[#f4f5f6] sm:p-7">
          <span className="text-xs font-bold uppercase tracking-[.17em] text-[#80dce4]">
            Market Lab
          </span>

          <h2 className="mt-4 font-[family-name:var(--font-fraunces)] text-2xl leading-tight sm:text-3xl">
            Learn to read the market.
          </h2>

          <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#c1cfd9]">
            Explore charts and practice decisions with fictional funds. No real-money trades.
          </p>

          <div
            aria-hidden="true"
            className="mt-auto flex h-20 items-end gap-2 pt-6 opacity-60"
          >
            {[18, 31, 26, 43, 37, 55, 44, 67, 52, 74, 63, 84].map((height, i) => (
              <span
                key={i}
                className="min-w-0 flex-1 rounded-t-[2px] bg-[#49b1bd]"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>

          <Link
            href="/lab"
            className="mt-5 inline-flex min-h-11 w-fit items-center rounded-full border border-white/35 px-5 text-sm font-semibold text-white hover:bg-white/10"
          >
            Open Market Lab
            <span aria-hidden="true" className="ml-2">
              →
            </span>
          </Link>
        </article>
      </section>

      <section aria-labelledby="home-preview-title" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[.17em] text-[var(--teal)]">
              Story previews
            </p>

            <h2
              id="home-preview-title"
              className="mt-2 font-[family-name:var(--font-fraunces)] text-2xl text-[var(--ink)] sm:text-3xl"
            >
              Three paths. Different tomorrows.
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-soft)]">
              These cards are previews only. Your real decisions happen inside Episode 01 —
              not from tapping a card here.
            </p>
          </div>

          <Link href="/world" className="text-sm font-semibold text-[var(--teal)] hover:underline">
            Play Episode 01 →
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {previewScenes.map((shot) => (
            <Link
              key={shot.id}
              href="/world"
              className="group/scene relative isolate block aspect-[16/11] overflow-hidden rounded-2xl border border-[var(--border)] bg-[#101e2a] text-white"
            >
              <Image
                src={shot.image}
                alt={`Preview: ${shot.label}`}
                fill
                sizes="(max-width: 640px) 100vw, 33vw"
                className="object-cover transition-transform duration-700 group-hover/scene:scale-105 motion-reduce:transform-none"
              />

              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#030c13]/90 via-[#030c13]/15 to-transparent"
              />

              <span className="absolute left-3 top-3 rounded-full border border-white/30 bg-black/45 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#ead6b9]">
                Preview
              </span>

              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                <p className="text-base font-semibold">{shot.label}</p>
                <p className="mt-1 text-xs text-[#d2ddde]">{shot.note}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)] px-5 py-4"
        aria-label="Your progress at a glance"
      >
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-[var(--ink-soft)]">
            Your learning progress
          </p>

          <p className="mt-1 text-sm text-[var(--ink)]">
            <strong>{completed}</strong> of 365 lessons completed
            <span className="mx-2 text-[var(--ink-soft)]">·</span>
            <strong>{progress.xp}</strong> XP
            <span className="mx-2 text-[var(--ink-soft)]">·</span>
            {`${progress.streak.current}-day study streak`}
          </p>
        </div>

        <Link
          href="/progress"
          className="inline-flex min-h-10 items-center rounded-full border border-[var(--border)] px-4 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-muted)]"
        >
          View progress
        </Link>
      </section>
    </div>
  );
}
