"use client";

import { useMemo, useState } from "react";
import type { PracticeItem } from "@/curriculum/types";

export function PracticePanel({
  items,
  onComplete,
  completed,
}: {
  items: PracticeItem[];
  completed: boolean;
  onComplete: () => void;
}) {
  const [doneIds, setDoneIds] = useState<string[]>([]);
  const allDone = useMemo(
    () => items.every((i) => doneIds.includes(i.id)) || completed,
    [items, doneIds, completed],
  );

  return (
    <div className="space-y-4 animate-fade-up">
      {items.map((item) => (
        <div
          key={item.id}
          className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--cyan)]">
            Guided practice
          </p>
          <h3 className="mt-2 font-[family-name:var(--font-fraunces)] text-xl">{item.prompt}</h3>
          <PracticeItemUI
            item={item}
            locked={doneIds.includes(item.id) || completed}
            onSolved={() => setDoneIds((d) => (d.includes(item.id) ? d : [...d, item.id]))}
          />
        </div>
      ))}
      <button
        type="button"
        disabled={!allDone || completed}
        onClick={onComplete}
        className="inline-flex min-h-11 items-center rounded-full bg-[var(--lime)] px-5 text-sm font-semibold text-[var(--lime-ink)] disabled:opacity-50"
      >
        {completed ? "Practice complete" : "Mark practice complete"}
      </button>
    </div>
  );
}

function PracticeItemUI({
  item,
  onSolved,
  locked,
}: {
  item: PracticeItem;
  onSolved: () => void;
  locked: boolean;
}) {
  const [msg, setMsg] = useState<string | null>(null);

  if (item.kind === "compare") {
    return (
      <div className="mt-4 space-y-3">
        <div className="grid gap-2 sm:grid-cols-2">
          <p className="rounded-xl bg-[color-mix(in_oklab,var(--teal)_12%,transparent)] px-3 py-2 text-xs font-semibold">
            {item.leftLabel}
          </p>
          <p className="rounded-xl bg-[color-mix(in_oklab,var(--cyan)_12%,transparent)] px-3 py-2 text-xs font-semibold">
            {item.rightLabel}
          </p>
        </div>
        {item.options.map((opt) => (
          <div key={opt.id} className="rounded-2xl border border-[var(--border)] p-3">
            <p className="text-sm">{opt.text}</p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                disabled={locked}
                className="rounded-full border border-[var(--border)] px-3 py-1 text-xs"
                onClick={() => {
                  const ok = opt.correctSide === "left";
                  setMsg(ok ? "Correct." : "Not quite — try the other side.");
                  if (ok) onSolved();
                }}
              >
                {item.leftLabel}
              </button>
              <button
                type="button"
                disabled={locked}
                className="rounded-full border border-[var(--border)] px-3 py-1 text-xs"
                onClick={() => {
                  const ok = opt.correctSide === "right";
                  setMsg(ok ? "Correct." : "Not quite — try the other side.");
                  if (ok) onSolved();
                }}
              >
                {item.rightLabel}
              </button>
            </div>
          </div>
        ))}
        {msg ? <p className="text-sm text-[var(--ink-soft)]">{msg}</p> : null}
      </div>
    );
  }

  if (item.kind === "sort") {
    return (
      <div className="mt-4 space-y-3">
        {item.items.map((row) => (
          <div key={row.id} className="rounded-2xl border border-[var(--border)] p-3">
            <p className="text-sm">{row.text}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {item.categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  disabled={locked}
                  className="rounded-full border border-[var(--border)] px-3 py-1 text-xs"
                  onClick={() => {
                    const ok = row.correctCategoryId === cat.id;
                    setMsg(ok ? "Correct sort." : "Wrong category — try again.");
                    if (ok) onSolved();
                  }}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        ))}
        {msg ? <p className="text-sm text-[var(--ink-soft)]">{msg}</p> : null}
      </div>
    );
  }

  if (item.kind === "multiple_choice_practice" || item.kind === "label") {
    const choices = item.kind === "label" ? item.labels : item.choices;
    return (
      <div className="mt-4 space-y-2">
        {"diagram" in item ? (
          <pre className="overflow-x-auto rounded-xl bg-[var(--ink)] p-3 text-xs text-[var(--lime)]">
            {item.diagram}
          </pre>
        ) : null}
        {choices.map((c) => (
          <button
            key={c.id}
            type="button"
            disabled={locked}
            className="block w-full rounded-2xl border border-[var(--border)] px-3 py-2 text-left text-sm"
            onClick={() => {
              setMsg(c.correct ? "Correct." : "Not this one.");
              if (c.correct) onSolved();
            }}
          >
            {c.text}
          </button>
        ))}
        {msg ? (
          <p className="text-sm text-[var(--ink-soft)]">
            {msg}
            {"explanation" in item && item.kind === "multiple_choice_practice"
              ? ` ${item.explanation}`
              : ""}
          </p>
        ) : null}
      </div>
    );
  }

  // identify
  return (
    <div className="mt-4 space-y-4">
      {item.scenarios.map((s) => (
        <div key={s.id} className="rounded-2xl border border-[var(--border)] p-3">
          <p className="text-sm font-medium">{s.description}</p>
          <div className="mt-2 space-y-2">
            {s.choices.map((c) => (
              <button
                key={c.id}
                type="button"
                disabled={locked}
                className="block w-full rounded-xl border border-[var(--border)] px-3 py-2 text-left text-sm"
                onClick={() => {
                  setMsg(c.correct ? "Correct." : "Try another option.");
                  if (c.correct) onSolved();
                }}
              >
                {c.text}
              </button>
            ))}
          </div>
        </div>
      ))}
      {msg ? <p className="text-sm text-[var(--ink-soft)]">{msg}</p> : null}
    </div>
  );
}
