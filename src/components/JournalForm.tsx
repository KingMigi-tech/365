"use client";

import { useState } from "react";

export function LearningJournalForm({
  defaultDay,
  onSaved,
}: {
  defaultDay?: number | null;
  onSaved: (payload: {
    day: number | null;
    understood: string;
    confused: string;
    helpedMost: string;
  }) => void;
}) {
  const [day, setDay] = useState(defaultDay ? String(defaultDay) : "");
  const [understood, setUnderstood] = useState("");
  const [confused, setConfused] = useState("");
  const [helpedMost, setHelpedMost] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  return (
    <form
      className="space-y-3 rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!understood.trim() || !confused.trim() || !helpedMost.trim()) {
          setStatus("Please fill all fields.");
          return;
        }
        onSaved({
          day: day ? Number(day) : null,
          understood,
          confused,
          helpedMost,
        });
        setUnderstood("");
        setConfused("");
        setHelpedMost("");
        setStatus("Saved on this device.");
      }}
    >
      <h2 className="font-[family-name:var(--font-fraunces)] text-xl">Learning journal</h2>
      <label className="block text-sm">
        Day (optional)
        <input
          className="mt-1 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2"
          value={day}
          onChange={(e) => setDay(e.target.value)}
          inputMode="numeric"
          placeholder="e.g. 7"
        />
      </label>
      <label className="block text-sm">
        What I understood
        <textarea
          className="mt-1 min-h-20 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2"
          value={understood}
          onChange={(e) => setUnderstood(e.target.value)}
          required
        />
      </label>
      <label className="block text-sm">
        What confused me
        <textarea
          className="mt-1 min-h-20 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2"
          value={confused}
          onChange={(e) => setConfused(e.target.value)}
          required
        />
      </label>
      <label className="block text-sm">
        Exercise that helped most
        <textarea
          className="mt-1 min-h-20 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2"
          value={helpedMost}
          onChange={(e) => setHelpedMost(e.target.value)}
          required
        />
      </label>
      <button
        type="submit"
        className="rounded-full bg-[var(--lime)] px-4 py-2 text-sm font-semibold text-[var(--lime-ink)]"
      >
        Save learning entry
      </button>
      {status ? <p className="text-sm text-[var(--ink-soft)]">{status}</p> : null}
    </form>
  );
}

export function ProductFeedbackForm({
  defaultDay,
  onSaved,
}: {
  defaultDay?: number | null;
  onSaved: (payload: {
    day: number | null;
    observedFriction: string;
    proposedSolution: string;
    productChange?: string;
  }) => void;
}) {
  const [day, setDay] = useState(defaultDay ? String(defaultDay) : "");
  const [observedFriction, setObservedFriction] = useState("");
  const [proposedSolution, setProposedSolution] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  return (
    <form
      className="space-y-3 rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!observedFriction.trim() || !proposedSolution.trim()) {
          setStatus("Please describe friction and a proposed fix.");
          return;
        }
        onSaved({
          day: day ? Number(day) : null,
          observedFriction,
          proposedSolution,
          productChange: proposedSolution,
        });
        setObservedFriction("");
        setProposedSolution("");
        setStatus("Discovery entry saved on this device.");
      }}
    >
      <h2 className="font-[family-name:var(--font-fraunces)] text-xl">Product discovery log</h2>
      <p className="text-sm text-[var(--ink-soft)]">
        Separate from learning notes. Append-only research for The Journey.
      </p>
      <label className="block text-sm">
        Related day (optional)
        <input
          className="mt-1 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2"
          value={day}
          onChange={(e) => setDay(e.target.value)}
          inputMode="numeric"
        />
      </label>
      <label className="block text-sm">
        Observed friction
        <textarea
          className="mt-1 min-h-20 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2"
          value={observedFriction}
          onChange={(e) => setObservedFriction(e.target.value)}
          required
        />
      </label>
      <label className="block text-sm">
        Proposed solution
        <textarea
          className="mt-1 min-h-20 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2"
          value={proposedSolution}
          onChange={(e) => setProposedSolution(e.target.value)}
          required
        />
      </label>
      <button
        type="submit"
        className="rounded-full bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-[var(--lime)]"
      >
        Log finding
      </button>
      {status ? <p className="text-sm text-[var(--ink-soft)]">{status}</p> : null}
    </form>
  );
}
