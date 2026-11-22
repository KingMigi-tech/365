import { nextChallengeHint } from "@/lib/market-lab/learning";
import type { SkillVector } from "@/lib/market-lab/types";

export function CoachPanel({
  feedback,
  skills,
}: {
  feedback: string | null;
  skills: SkillVector;
}) {
  return (
    <section className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4 sm:p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--cyan)]">Coach</p>
      <h2 className="mt-1 font-[family-name:var(--font-fraunces)] text-xl">Learning feedback</h2>
      <p className="mt-3 text-sm text-[var(--ink)]">
        {feedback ??
          "Observe the chart, form a hypothesis or choose Wait, then reveal the next session."}
      </p>
      <p className="mt-4 text-sm text-[var(--ink-soft)]">
        Next focus: {nextChallengeHint(skills)} Mastery — not virtual profit — unlocks harder tools.
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-2 text-xs text-[var(--ink-soft)] sm:grid-cols-3">
        {Object.entries(skills).map(([k, v]) => (
          <li key={k} className="rounded-xl border border-[var(--border)] px-2 py-1">
            {k.replace("_", " ")}: {(v * 100).toFixed(0)}%
          </li>
        ))}
      </ul>
    </section>
  );
}
