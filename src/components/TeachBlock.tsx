import type { TeachStep } from "@/curriculum/types";

export function TeachBlock({
  step,
  onComplete,
  completed,
}: {
  step: TeachStep;
  completed: boolean;
  onComplete: () => void;
}) {
  return (
    <article className="animate-fade-up rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5 shadow-sm sm:p-7">
      <h2 className="font-[family-name:var(--font-fraunces)] text-2xl text-[var(--ink)]">
        {step.title}
      </h2>
      <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-[var(--ink)]">
        {step.body.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
      {step.callout ? (
        <p className="mt-4 rounded-2xl bg-[color-mix(in_oklab,var(--cyan)_16%,transparent)] px-4 py-3 text-sm text-[var(--ink)]">
          {step.callout}
        </p>
      ) : null}
      <button
        type="button"
        onClick={onComplete}
        disabled={completed}
        className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--lime)] px-5 text-sm font-semibold text-[var(--lime-ink)] transition enabled:hover:brightness-105 disabled:cursor-default disabled:opacity-60"
      >
        {completed ? "Understood" : "Mark understood"}
      </button>
    </article>
  );
}
