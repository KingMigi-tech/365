"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { budgetDashboardSchema, type BudgetDashboard } from "@/lib/mentor/budget/schema";

function formatTokens(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function warningLabel(level: BudgetDashboard["warningLevel"]) {
  switch (level) {
    case "none": return "Within budget";
    case "watch": return "Watch · 70%+";
    case "high": return "High · 85%+";
    case "critical": return "Critical · 95%+";
    case "exhausted": return "Hard limit reached";
  }
}

export function MentorResourceDashboard() {
  const [data, setData] = useState<BudgetDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/mentor/budget", { credentials: "same-origin", cache: "no-store" });
        if (!response.ok) throw new Error("Budget snapshot unavailable");
        const json: unknown = await response.json();
        if (cancelled) return;
        setData(budgetDashboardSchema.parse(json));
        setError(null);
      } catch {
        if (!cancelled) setError("Could not load Mentor resource usage.");
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--teal)]">AI Mentor · Resources</p>
        <h1 className="font-[family-name:var(--font-fraunces)] text-3xl text-[var(--ink)]">Token budget</h1>
        <p className="max-w-2xl text-sm text-[var(--ink-soft)]">
          Tracks Mentor AI allocation on the server. API credentials never appear here.
          Offline teaching remains free. Live and research spend only when those features are enabled.
        </p>
        <p className="text-sm"><Link href="/settings" className="text-[var(--teal)] underline">Back to settings</Link></p>
      </header>

      {error && <p className="rounded-2xl border border-[var(--danger)] px-4 py-3 text-sm" role="alert">{error}</p>}
      {!data && !error && <p className="text-sm text-[var(--ink-soft)]" role="status">Loading resource usage…</p>}

      {data && (
        <>
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5 space-y-3" aria-label="Allocation status">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Allocation</h2>
              <span className="rounded-full border border-[var(--border)] px-3 py-1 text-xs">{warningLabel(data.warningLevel)}</span>
            </div>
            <p className="text-sm text-[var(--ink-soft)]">{data.config.providerQuotaNote}</p>
            <dl className="grid gap-3 sm:grid-cols-2 text-sm">
              <div><dt className="text-[var(--ink-soft)]">Stated allocation</dt><dd className="font-semibold">{formatTokens(data.config.statedAllocationTokens)}</dd></div>
              <div><dt className="text-[var(--ink-soft)]">Provider status</dt><dd className="font-semibold capitalize">{data.config.providerQuotaStatus.replaceAll("_", " ")}</dd></div>
              <div><dt className="text-[var(--ink-soft)]">Used (weighted)</dt><dd className="font-semibold">{formatTokens(data.cumulative.weightedAllowanceUnits)}</dd></div>
              <div><dt className="text-[var(--ink-soft)]">Remaining under hard cap</dt><dd className="font-semibold">{formatTokens(data.remainingUnderHardCap)}</dd></div>
              <div><dt className="text-[var(--ink-soft)]">Emergency reserve</dt><dd className="font-semibold">{formatTokens(data.config.emergencyReserveTokens)}</dd></div>
              <div><dt className="text-[var(--ink-soft)]">Outstanding reservations</dt><dd className="font-semibold">{formatTokens(data.reservedOutstanding)}</dd></div>
            </dl>
            <div className="h-3 overflow-hidden rounded-full bg-[var(--paper)]" aria-hidden="true">
              <div
                className="h-full rounded-full bg-[var(--teal)]"
                style={{ width: `${Math.min(100, Math.round(data.usedFractionOfAllocation * 100))}%` }}
              />
            </div>
            <p className="text-xs text-[var(--ink-soft)]">
              Warnings at {Math.round(data.config.warningFractions[0] * 100)}% / {Math.round(data.config.warningFractions[1] * 100)}% / {Math.round(data.config.warningFractions[2] * 100)}%.
              Hard cap at {formatTokens(data.config.hardCapTokens)} weighted units.
            </p>
          </section>

          <section className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5 space-y-3" aria-label="Usage breakdown">
            <h2 className="text-lg font-semibold">Usage breakdown</h2>
            <dl className="grid gap-3 sm:grid-cols-2 text-sm">
              <div><dt className="text-[var(--ink-soft)]">Input tokens</dt><dd>{formatTokens(data.cumulative.inputTokens)}</dd></div>
              <div><dt className="text-[var(--ink-soft)]">Output tokens</dt><dd>{formatTokens(data.cumulative.outputTokens)}</dd></div>
              <div><dt className="text-[var(--ink-soft)]">Embedding tokens</dt><dd>{formatTokens(data.cumulative.embeddingTokens)}</dd></div>
              <div><dt className="text-[var(--ink-soft)]">Research tokens</dt><dd>{formatTokens(data.cumulative.researchTokens)}</dd></div>
              <div><dt className="text-[var(--ink-soft)]">Today ({data.daily.day})</dt><dd>{formatTokens(data.daily.weightedAllowanceUnits)} weighted</dd></div>
              <div><dt className="text-[var(--ink-soft)]">Cache avoided</dt><dd>{formatTokens(data.cache.avoidedWeightedUnits)} weighted · {formatTokens(data.cache.hits)} hits</dd></div>
            </dl>
            <h3 className="pt-2 text-sm font-semibold">By feature</h3>
            <ul className="space-y-2 text-sm">
              {Object.entries(data.byFeature).map(([feature, usage]) => (
                <li key={feature} className="flex justify-between gap-3 border-b border-[var(--border)] py-2">
                  <span className="capitalize">{feature.replaceAll("_", " ")}</span>
                  <span>{formatTokens(usage.weightedAllowanceUnits)} weighted</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5 space-y-3" aria-label="Controls">
            <h2 className="text-lg font-semibold">Controls</h2>
            <ul className="list-disc space-y-2 pl-5 text-sm text-[var(--ink-soft)]">
              <li>Rate limit: {data.rateLimit.requestsInWindow}/{data.rateLimit.limitPerMinute} requests in the current minute.</li>
              <li>Simple model: {data.config.simpleModelId}</li>
              <li>Complex model: {data.config.complexModelId}</li>
              <li>Free-model allowance weight: ×{data.config.freeModelAllowanceWeight}</li>
              <li>Web research spend: {data.config.researchEnabled ? "enabled on server" : "disabled (fail closed)"}</li>
              <li>Conversations tracked: {data.byConversation.length} (latest heavy spenders only).</li>
            </ul>
            {data.byConversation.length > 0 && (
              <ul className="space-y-2 text-sm">
                {data.byConversation.slice(0, 8).map(row => (
                  <li key={row.conversationId} className="flex justify-between gap-3 border-b border-[var(--border)] py-2">
                    <span className="truncate">{row.conversationId}</span>
                    <span>{formatTokens(row.weightedAllowanceUnits)} · {row.requests} req</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
