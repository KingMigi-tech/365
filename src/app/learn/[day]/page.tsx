import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DayLessonClient } from "@/components/DayLessonClient";
import { GateBanner } from "@/components/GateBanner";
import { getDay, isFullLesson } from "@/curriculum";

type Props = { params: Promise<{ day: string }> };

export function generateStaticParams() {
  return Array.from({ length: 30 }, (_, i) => ({ day: String(i + 1) }));
}

export default async function LearnDayPage({ params }: Props) {
  const { day: dayRaw } = await params;
  const day = Number(dayRaw);
  if (!Number.isInteger(day) || day < 1 || day > 365) notFound();

  const entry = getDay(day);
  if (!entry) notFound();

  if (!isFullLesson(entry)) {
    return (
      <div className="space-y-4">
        <GateBanner
          title={`Day ${day} is drafted, not fully authored`}
          body={`${entry.title}. Status: coming soon / draft. Month theme: ${entry.monthHint}. We never fake completed lesson content.`}
        />
        <Link href="/progress" className="text-sm text-[var(--teal)]">
          Back to journey map
        </Link>
      </div>
    );
  }

  return (
    <Suspense fallback={<p className="text-sm text-[var(--ink-soft)]">Loading lesson…</p>}>
      <DayLessonClient lesson={entry} />
    </Suspense>
  );
}
