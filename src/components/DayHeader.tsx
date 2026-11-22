import { ProgressRing } from "./ProgressRing";

export function DayHeader({
  day,
  title,
  subtitle,
  stepLabel,
  stepIndex,
  stepCount,
}: {
  day: number;
  title: string;
  subtitle: string;
  stepLabel: string;
  stepIndex: number;
  stepCount: number;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--teal)]">
          Day {day} · {stepLabel}
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-fraunces)] text-3xl leading-tight text-[var(--ink)] sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 max-w-xl text-[var(--ink-soft)]">{subtitle}</p>
      </div>
      <ProgressRing value={stepIndex} max={stepCount} label="steps" size={76} />
    </div>
  );
}
