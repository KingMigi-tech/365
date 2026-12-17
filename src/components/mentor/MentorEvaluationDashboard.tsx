"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { improvementDashboardSchema, type ImprovementDashboard } from "@/lib/mentor/eval/schema";

function pct(value: number) {
  return `${Math.round(value * 1000) / 10}%`;
}

function formatMs(value: number) {
  return `${Math.round(value * 100) / 100} ms`;
}

export function MentorEvaluationDashboard() {
  const [data, setData] = useState<ImprovementDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/mentor/eval", { credentials: "same-origin", cache: "no-store" });
        if (!response.ok) throw new Error("unavailable");
        const json: unknown = await response.json();
        if (cancelled) return;
        setData(improvementDashboardSchema.parse(json));
        setError(null);
      } catch {
        if (!cancelled) setError("Could not load Mentor evaluation metrics.");
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--teal)]">AI Mentor · Evaluation</p>
        <h1 className="font-[family-name:var(--font-fraunces)] text-3xl text-[var(--ink)]">Improvement dashboard</h1>
        <p className="max-w-2xl text-sm text-[var(--ink-soft)]">
          Frozen baseline vs later Mentor versions on holdout-safe datasets. API usage is not model training.
        </p>
        <p className="text-sm"><Link href="/settings" className="text-[var(--teal)] underline">Back to settings</Link></p>
      </header>

      {error && <p className="rounded-2xl border border-[var(--danger)] px-4 py-3 text-sm" role="alert">{error}</p>}
      {!data && !error && <p className="text-sm text-[var(--ink-soft)]" role="status">Loading evaluation…</p>}

      {data && (
        <>
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5 space-y-3" aria-label="Benchmark overview">
            <h2 className="text-lg font-semibold">Benchmark</h2>
            <p className="text-sm text-[var(--ink-soft)]">{data.disclaimer}</p>
            <dl className="grid gap-3 sm:grid-cols-2 text-sm">
              <div><dt className="text-[var(--ink-soft)]">Frozen baseline</dt><dd className="font-semibold">{data.frozenBaselineId}</dd></div>
              <div><dt className="text-[var(--ink-soft)]">Dataset</dt><dd className="font-semibold">{data.datasetVersion}</dd></div>
              <div><dt className="text-[var(--ink-soft)]">Pending feedback</dt><dd className="font-semibold">{data.pendingFeedback}</dd></div>
              <div><dt className="text-[var(--ink-soft)]">Pending corrections</dt><dd className="font-semibold">{data.pendingCorrections}</dd></div>
            </dl>
          </section>

          <section className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5 space-y-3" aria-label="Runs over time">
            <h2 className="text-lg font-semibold">Runs</h2>
            <ul className="space-y-3 text-sm">
              {data.runs.map(run => (
                <li key={run.runId} className="border-b border-[var(--border)] pb-3">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="font-semibold">{run.mentorVersionId}{run.isBaselineRun ? " · baseline" : ""}</span>
                    <span className="text-[var(--ink-soft)]">{new Date(run.finishedAt).toLocaleString()}</span>
                  </div>
                  <dl className="mt-2 grid gap-2 sm:grid-cols-3">
                    <div><dt className="text-[var(--ink-soft)]">Accuracy</dt><dd>{pct(run.overallAccuracy)}</dd></div>
                    <div><dt className="text-[var(--ink-soft)]">Holdout</dt><dd>{pct(run.holdoutAccuracy)}</dd></div>
                    <div><dt className="text-[var(--ink-soft)]">Citations</dt><dd>{pct(run.citationRate)}</dd></div>
                    <div><dt className="text-[var(--ink-soft)]">Latency</dt><dd>{formatMs(run.avgLatencyMs)}</dd></div>
                    <div><dt className="text-[var(--ink-soft)]">Input tokens</dt><dd>{run.totalInputTokens}</dd></div>
                    <div><dt className="text-[var(--ink-soft)]">Output tokens</dt><dd>{run.totalOutputTokens}</dd></div>
                  </dl>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5 space-y-3" aria-label="Category scores">
            <h2 className="text-lg font-semibold">Latest categories</h2>
            <ul className="space-y-2 text-sm">
              {data.latestByCategory.map(row => (
                <li key={row.category} className="flex justify-between gap-3 border-b border-[var(--border)] py-2">
                  <span className="capitalize">{row.category.replaceAll("_", " ")}</span>
                  <span>{pct(row.accuracy)} · {row.passed}/{row.scored} · {formatMs(row.avgLatencyMs)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5 space-y-3" aria-label="Improvement kinds">
            <h2 className="text-lg font-semibold">What counts as improvement</h2>
            <ul className="space-y-2 text-sm">
              {data.improvementKindLegend.map(item => (
                <li key={item.kind} className="border-b border-[var(--border)] py-2">
                  <p className="font-semibold capitalize">{item.kind.replaceAll("_", " ")}
                    {item.isModelTraining ? " · genuine training" : ""}
                  </p>
                  <p className="text-[var(--ink-soft)]">{item.means}</p>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
