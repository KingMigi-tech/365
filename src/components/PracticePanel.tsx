"use client";

import { useMemo, useState } from "react";
import type { PracticeItem } from "@/curriculum/types";
import { InteractivePriceChart } from "@/components/InteractivePriceChart";

export function PracticePanel({
  items,
  onComplete,
  completed,
}: {
  items: PracticeItem[];
  completed: boolean;
  onComplete: () => void;
}) {
  const itemsKey = items.map((i) => i.id).join("|");
  const [doneIds, setDoneIds] = useState<string[]>([]);

  const allDone = useMemo(
    () => items.every((i) => doneIds.includes(i.id)) || completed,
    [items, doneIds, completed],
  );

  return (
    <div className="space-y-4 animate-fade-up">
      {items.map((item) => (
        <div
          key={`${itemsKey}:${item.id}`}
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
  if (item.kind === "compare") {
    return <ComparePractice item={item} locked={locked} onSolved={onSolved} />;
  }
  if (item.kind === "sort") {
    return <SortPractice item={item} locked={locked} onSolved={onSolved} />;
  }
  if (item.kind === "identify") {
    return <IdentifyPractice item={item} locked={locked} onSolved={onSolved} />;
  }
  if (item.kind === "price_match") {
    return <PriceMatchPractice item={item} locked={locked} onSolved={onSolved} />;
  }
  if (item.kind === "chart_identify") {
    return (
      <InteractivePriceChart
        points={item.points}
        questions={item.questions}
        locked={locked}
        onAllSolved={onSolved}
      />
    );
  }
  if (item.kind === "multiple_choice_practice" || item.kind === "label") {
    return <SingleChoicePractice item={item} locked={locked} onSolved={onSolved} />;
  }
  return null;
}

function ComparePractice({
  item,
  locked,
  onSolved,
}: {
  item: Extract<PracticeItem, { kind: "compare" }>;
  locked: boolean;
  onSolved: () => void;
}) {
  const [solved, setSolved] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<Record<string, string>>({});

  function markRow(optId: string, ok: boolean, failMsg: string) {
    setFeedback((f) => ({
      ...f,
      [optId]: ok ? "Correct." : failMsg,
    }));
    if (!ok) return;
    const next = { ...solved, [optId]: true };
    setSolved(next);
    if (item.options.every((o) => next[o.id])) {
      queueMicrotask(() => onSolved());
    }
  }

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
      {item.options.map((opt) => {
        const rowLocked = locked || Boolean(solved[opt.id]);
        return (
          <div key={opt.id} className="rounded-2xl border border-[var(--border)] p-3">
            <p className="text-sm">{opt.text}</p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                disabled={rowLocked}
                aria-label={`${opt.text} — ${item.leftLabel}`}
                className="rounded-full border border-[var(--border)] px-3 py-1 text-xs"
                onClick={() =>
                  markRow(opt.id, opt.correctSide === "left", "Not quite — try the other side.")
                }
              >
                {item.leftLabel}
              </button>
              <button
                type="button"
                disabled={rowLocked}
                aria-label={`${opt.text} — ${item.rightLabel}`}
                className="rounded-full border border-[var(--border)] px-3 py-1 text-xs"
                onClick={() =>
                  markRow(opt.id, opt.correctSide === "right", "Not quite — try the other side.")
                }
              >
                {item.rightLabel}
              </button>
            </div>
            {feedback[opt.id] ? (
              <p className="mt-2 text-sm text-[var(--ink-soft)]" role="status">
                {feedback[opt.id]}
              </p>
            ) : null}
          </div>
        );
      })}
      <p className="text-xs text-[var(--ink-soft)]">
        Solved {Object.keys(solved).length}/{item.options.length} comparisons
      </p>
    </div>
  );
}

function SortPractice({
  item,
  locked,
  onSolved,
}: {
  item: Extract<PracticeItem, { kind: "sort" }>;
  locked: boolean;
  onSolved: () => void;
}) {
  const [solved, setSolved] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<Record<string, string>>({});

  return (
    <div className="mt-4 space-y-3">
      {item.items.map((row) => {
        const rowLocked = locked || Boolean(solved[row.id]);
        return (
          <div key={row.id} className="rounded-2xl border border-[var(--border)] p-3">
            <p className="text-sm">{row.text}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {item.categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  disabled={rowLocked}
                  className="rounded-full border border-[var(--border)] px-3 py-1 text-xs"
                  onClick={() => {
                    const ok = row.correctCategoryId === cat.id;
                    setFeedback((f) => ({
                      ...f,
                      [row.id]: ok ? "Correct sort." : "Wrong category — try again.",
                    }));
                    if (!ok) return;
                    const next = { ...solved, [row.id]: true };
                    setSolved(next);
                    if (item.items.every((r) => next[r.id])) {
                      queueMicrotask(() => onSolved());
                    }
                  }}
                >
                  {cat.label}
                </button>
              ))}
            </div>
            {feedback[row.id] ? (
              <p className="mt-2 text-sm text-[var(--ink-soft)]" role="status">
                {feedback[row.id]}
              </p>
            ) : null}
          </div>
        );
      })}
      <p className="text-xs text-[var(--ink-soft)]">
        Sorted {Object.keys(solved).length}/{item.items.length}
      </p>
    </div>
  );
}

function IdentifyPractice({
  item,
  locked,
  onSolved,
}: {
  item: Extract<PracticeItem, { kind: "identify" }>;
  locked: boolean;
  onSolved: () => void;
}) {
  const [solved, setSolved] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<Record<string, string>>({});

  return (
    <div className="mt-4 space-y-4">
      {item.scenarios.map((s) => {
        const rowLocked = locked || Boolean(solved[s.id]);
        return (
          <div key={s.id} className="rounded-2xl border border-[var(--border)] p-3">
            <p className="text-sm font-medium">{s.description}</p>
            <div className="mt-2 space-y-2">
              {s.choices.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  disabled={rowLocked}
                  className="block w-full rounded-xl border border-[var(--border)] px-3 py-2 text-left text-sm"
                  onClick={() => {
                    setFeedback((f) => ({
                      ...f,
                      [s.id]: c.correct ? "Correct." : "Try another option.",
                    }));
                    if (!c.correct) return;
                    const next = { ...solved, [s.id]: true };
                    setSolved(next);
                    if (item.scenarios.every((sc) => next[sc.id])) {
                      queueMicrotask(() => onSolved());
                    }
                  }}
                >
                  {c.text}
                </button>
              ))}
            </div>
            {feedback[s.id] ? (
              <p className="mt-2 text-sm text-[var(--ink-soft)]" role="status">
                {feedback[s.id]}
              </p>
            ) : null}
          </div>
        );
      })}
      <p className="text-xs text-[var(--ink-soft)]">
        Scenarios solved {Object.keys(solved).length}/{item.scenarios.length}
      </p>
    </div>
  );
}

function SingleChoicePractice({
  item,
  locked,
  onSolved,
}: {
  item: Extract<PracticeItem, { kind: "multiple_choice_practice" | "label" }>;
  locked: boolean;
  onSolved: () => void;
}) {
  const [msg, setMsg] = useState<string | null>(null);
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
        <p className="text-sm text-[var(--ink-soft)]" role="status">
          {msg}
          {"explanation" in item && item.kind === "multiple_choice_practice"
            ? ` ${item.explanation}`
            : ""}
        </p>
      ) : null}
    </div>
  );
}

function PriceMatchPractice({
  item,
  locked,
  onSolved,
}: {
  item: Extract<PracticeItem, { kind: "price_match" }>;
  locked: boolean;
  onSolved: () => void;
}) {
  const [solved, setSolved] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<Record<string, string>>({});

  return (
    <div className="mt-4 space-y-4">
      {item.scenarios.map((s) => (
        <div key={s.id} className="rounded-2xl border border-[var(--border)] p-3">
          <p className="text-sm font-medium">{s.question}</p>
          <p className="mt-2 font-mono text-xs text-[var(--ink-soft)]">
            Buyer max (bid): {s.buyerBid} · Seller min (ask): {s.sellerAsk}
          </p>
          <div className="mt-2 space-y-2">
            {s.choices.map((c) => (
              <button
                key={c.id}
                type="button"
                disabled={locked || solved.includes(s.id)}
                className="block w-full rounded-xl border border-[var(--border)] px-3 py-2 text-left text-sm"
                onClick={() => {
                  if (!c.correct) {
                    setFeedback((f) => ({
                      ...f,
                      [s.id]: "Not yet — compare the buyer max to the seller min.",
                    }));
                    return;
                  }
                  setFeedback((f) => ({ ...f, [s.id]: s.explanation }));
                  const next = solved.includes(s.id) ? solved : [...solved, s.id];
                  setSolved(next);
                  if (next.length === item.scenarios.length) {
                    queueMicrotask(() => onSolved());
                  }
                }}
              >
                {c.text}
              </button>
            ))}
          </div>
          {feedback[s.id] ? (
            <p className="mt-2 text-sm text-[var(--ink-soft)]" role="status">
              {feedback[s.id]}
            </p>
          ) : null}
        </div>
      ))}
    </div>
  );
}
