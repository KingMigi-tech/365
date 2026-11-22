"use client";

import { useMemo } from "react";
import {
  addLearningJournalEntry,
  addProductFeedbackEntry,
} from "@/lib/journal/service";
import { useMiguelStore } from "@/lib/progress/use-store";
import { LearningJournalForm, ProductFeedbackForm } from "./JournalForm";

export function LearningJournalPageClient() {
  const store = useMiguelStore();
  const entries = useMemo(
    () => store.learningJournal.slice().reverse(),
    [store.learningJournal],
  );

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--teal)]">
          Personal learning
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-fraunces)] text-3xl">Learning journal</h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          Track understanding, confusion, and helpful exercises. Separate from product research.
        </p>
      </header>
      <LearningJournalForm
        onSaved={(payload) => {
          addLearningJournalEntry(payload);
        }}
      />
      <ul className="space-y-3">
        {entries.map((e) => (
          <li
            key={e.id}
            className="rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4"
          >
            <p className="text-xs text-[var(--ink-soft)]">
              {new Date(e.createdAt).toLocaleString()} {e.day ? `· Day ${e.day}` : ""}
            </p>
            <p className="mt-2 text-sm">
              <strong>Understood:</strong> {e.understood}
            </p>
            <p className="mt-1 text-sm">
              <strong>Confused:</strong> {e.confused}
            </p>
            <p className="mt-1 text-sm">
              <strong>Helped:</strong> {e.helpedMost}
            </p>
          </li>
        ))}
        {entries.length === 0 ? (
          <li className="text-sm text-[var(--ink-soft)]">No learning entries yet.</li>
        ) : null}
      </ul>
    </div>
  );
}

export function FeedbackPageClient() {
  const store = useMiguelStore();
  const entries = useMemo(
    () => store.productFeedback.slice().reverse(),
    [store.productFeedback],
  );

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--cyan)]">
          Tester #001 research
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-fraunces)] text-3xl">
          Product discovery log
        </h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          Append-only findings with stable IDs. Do not rewrite the curriculum from a single comment
          here — triage weekly into the backlog.
        </p>
      </header>
      <ProductFeedbackForm
        onSaved={(payload) => {
          addProductFeedbackEntry(payload);
        }}
      />
      <ul className="space-y-3">
        {entries.map((e) => (
          <li
            key={e.id}
            className="rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-[var(--ink)] px-2 py-0.5 text-[var(--lime)]">
                {e.findingCode}
              </span>
              <span className="text-[var(--ink-soft)]">{e.status}</span>
              <span className="text-[var(--ink-soft)]">· {e.priority}</span>
              {e.day ? <span className="text-[var(--ink-soft)]">· Day {e.day}</span> : null}
            </div>
            <p className="mt-2 text-sm">
              <strong>Friction:</strong> {e.observedFriction}
            </p>
            <p className="mt-1 text-sm">
              <strong>Proposal:</strong> {e.proposedSolution}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
