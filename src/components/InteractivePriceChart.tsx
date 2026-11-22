"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";

export type ChartPoint = { label: string; price: number };
export type ChartQuestion = {
  id: string;
  prompt: string;
  correctLabel: string;
  hint: string;
  explanation: string;
};

export function InteractivePriceChart({
  points,
  questions,
  locked = false,
  onAllSolved,
}: {
  points: ChartPoint[];
  questions: ChartQuestion[];
  locked?: boolean;
  onAllSolved?: () => void;
}) {
  const [activeQ, setActiveQ] = useState(0);
  const [solved, setSolved] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const q = questions[Math.min(activeQ, questions.length - 1)];

  const { min, max, coords, path, w, h } = useMemo(() => {
    const prices = points.map((p) => p.price);
    const minP = Math.min(...prices) - 1;
    const maxP = Math.max(...prices) + 1;
    const width = 360;
    const height = 180;
    const pad = 32;
    const coordsInner = points.map((p, i) => {
      const x = pad + (i * (width - pad * 2)) / Math.max(1, points.length - 1);
      const y = pad + ((maxP - p.price) / (maxP - minP)) * (height - pad * 2);
      return { ...p, x, y };
    });
    const d = coordsInner
      .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(" ");
    return { min: minP, max: maxP, coords: coordsInner, path: d, w: width, h: height };
  }, [points]);

  function answerWithLabel(label: string) {
    if (locked || solved[q.id]) return;
    setSelected(label);
    if (label === q.correctLabel) {
      setFeedback(q.explanation);
      const next = { ...solved, [q.id]: true };
      setSolved(next);
      if (questions.every((item) => next[item.id])) {
        queueMicrotask(() => onAllSolved?.());
      }
    } else {
      setFeedback(`${q.hint} (You tapped ${label}.)`);
    }
  }

  const solvedCount = Object.keys(solved).length;

  return (
    <div className="mt-4 space-y-4">
      <figure className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4">
        <figcaption className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--teal)]">
          Educational sample (fictional) — tap a point to answer
        </figcaption>
        <div className="overflow-x-auto touch-pan-x">
          <svg
            viewBox={`0 0 ${w} ${h}`}
            width="100%"
            role="img"
            aria-label="Interactive line chart. Time on horizontal axis, price on vertical axis."
            className="max-w-lg"
          >
            {[0, 1, 2, 3].map((i) => {
              const y = 32 + i * ((h - 64) / 3);
              return (
                <line
                  key={i}
                  x1={32}
                  x2={w - 32}
                  y1={y}
                  y2={y}
                  stroke="color-mix(in oklab, var(--ink) 12%, transparent)"
                />
              );
            })}
            <line x1={32} y1={h - 32} x2={w - 32} y2={h - 32} stroke="var(--ink)" strokeWidth="1.5" />
            <line x1={32} y1={32} x2={32} y2={h - 32} stroke="var(--ink)" strokeWidth="1.5" />
            <text x={w / 2} y={h - 8} textAnchor="middle" className="fill-[var(--ink-soft)] text-[10px]">
              Time →
            </text>
            <text
              x={14}
              y={h / 2}
              textAnchor="middle"
              transform={`rotate(-90 14 ${h / 2})`}
              className="fill-[var(--ink-soft)] text-[10px]"
            >
              Price →
            </text>
            <text x={4} y={38} className="fill-[var(--ink-soft)] text-[9px]">
              {max.toFixed(0)}
            </text>
            <text x={4} y={h - 34} className="fill-[var(--ink-soft)] text-[9px]">
              {min.toFixed(0)}
            </text>
            <path d={path} fill="none" stroke="var(--teal)" strokeWidth="2.5" />
            {coords.map((c) => (
              <g key={c.label}>
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={selected === c.label ? 7 : 5}
                  fill="var(--lime)"
                  stroke="var(--ink)"
                  tabIndex={locked ? undefined : 0}
                  role="button"
                  aria-label={`${c.label}: price ${c.price}. Select to answer.`}
                  className="cursor-pointer outline-none focus-visible:stroke-[var(--cyan)]"
                  onClick={() => answerWithLabel(c.label)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      answerWithLabel(c.label);
                    }
                  }}
                />
                <text
                  x={c.x}
                  y={h - 16}
                  textAnchor="middle"
                  className="fill-[var(--ink-soft)] text-[9px]"
                >
                  {c.label}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </figure>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--cyan)]">
          Chart question {activeQ + 1} of {questions.length}
        </p>
        <p className="mt-2 text-sm font-medium">{q.prompt}</p>
        <p className="mt-2 text-xs text-[var(--ink-soft)]">
          Keyboard: Tab to a point, Enter to select. Text list below if the chart is hard to use.
        </p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {points.map((p) => (
            <li key={p.label}>
              <button
                type="button"
                disabled={locked || Boolean(solved[q.id])}
                className={cn(
                  "rounded-full border border-[var(--border)] px-3 py-1.5 text-xs",
                  selected === p.label && "border-[var(--teal)] bg-[color-mix(in_oklab,var(--teal)_14%,transparent)]",
                )}
                onClick={() => answerWithLabel(p.label)}
              >
                {p.label} ({p.price})
              </button>
            </li>
          ))}
        </ul>
        {feedback ? (
          <p className="mt-3 text-sm text-[var(--ink-soft)]" role="status">
            {feedback}
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs disabled:opacity-40"
            disabled={activeQ === 0}
            onClick={() => {
              setActiveQ((i) => Math.max(0, i - 1));
              setFeedback(null);
              setSelected(null);
            }}
          >
            Previous question
          </button>
          <button
            type="button"
            className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs disabled:opacity-40"
            disabled={activeQ >= questions.length - 1 || !solved[q.id]}
            onClick={() => {
              setActiveQ((i) => Math.min(questions.length - 1, i + 1));
              setFeedback(null);
              setSelected(null);
            }}
          >
            Next question
          </button>
        </div>
        <p className="mt-2 text-xs text-[var(--ink-soft)]">
          Solved {solvedCount}/{questions.length}
        </p>
      </div>
    </div>
  );
}
