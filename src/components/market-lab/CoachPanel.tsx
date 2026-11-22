"use client";

import { nextChallengeHint } from "@/lib/market-lab/learning";
import type { SkillVector } from "@/lib/market-lab/types";

export function CoachPanel({
  feedback,
  skills,
  compact,
  onClose,
}: {
  feedback: string | null;
  skills: SkillVector;
  compact?: boolean;
  onClose?: () => void;
}) {
  return (
    <section
      className={`border border-[var(--border)] bg-[var(--paper-elevated)] ${
        compact ? "rounded-t-2xl p-4 pb-6" : "rounded-xl p-3 sm:p-4"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--cyan)]">
            Coach
          </p>
          <h2 className="mt-0.5 font-[family-name:var(--font-fraunces)] text-lg">
            Learning feedback
          </h2>
        </div>
        {onClose ? (
          <button
            type="button"
            className="rounded-full border border-[var(--border)] px-3 py-1 text-xs"
            onClick={onClose}
          >
            Close
          </button>
        ) : null}
      </div>
      <p className="mt-2 text-sm text-[var(--ink)]">
        {feedback ??
          "Observe → mark structure → commit a plan (Wait counts) → reveal → grade process, not PnL."}
      </p>
      <p className="mt-3 text-xs text-[var(--ink-soft)]">
        Next focus: {nextChallengeHint(skills)} Mastery unlocks tools — not virtual profit.
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-1.5 text-[11px] text-[var(--ink-soft)] sm:grid-cols-3">
        {Object.entries(skills).map(([k, v]) => (
          <li key={k} className="rounded-lg border border-[var(--border)] px-2 py-1">
            {k.replace("_", " ")}: {(v * 100).toFixed(0)}%
          </li>
        ))}
      </ul>
    </section>
  );
}
