import type { NewsEvent } from "@/lib/market-lab/types";

export function NewsCard({ event }: { event: NewsEvent | null }) {
  if (!event) {
    return (
      <aside className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4 text-sm text-[var(--ink-soft)]">
        No fictional news released for the latest visible session.
      </aside>
    );
  }
  return (
    <aside className="rounded-3xl border border-[var(--warn)] bg-[color-mix(in_oklab,var(--warn)_10%,transparent)] p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--warn)]">
        {event.fictionalLabel}
      </p>
      <h3 className="mt-2 font-[family-name:var(--font-fraunces)] text-lg text-[var(--ink)]">
        {event.headline}
      </h3>
      <p className="mt-2 text-sm text-[var(--ink-soft)]">{event.body}</p>
      <p className="mt-3 text-xs text-[var(--ink-soft)]">
        News can influence expectations but does not guarantee direction. The internal simulation
        shock is never shown as a forecast.
      </p>
    </aside>
  );
}
