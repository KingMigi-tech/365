"use client";

import type { DecisionKind, TradeBias } from "@/lib/market-lab/types";

export type TradePlanDraft = {
  bias: TradeBias;
  invalidation: string;
  maxRiskPct: number;
  kind: DecisionKind;
  reason: string;
};

export function TradePlanCard({
  plan,
  onChange,
  equityCents,
  lastCloseCents,
}: {
  plan: TradePlanDraft;
  onChange: (next: TradePlanDraft) => void;
  equityCents: number;
  lastCloseCents: number;
}) {
  const riskBudget = Math.floor((equityCents * plan.maxRiskPct) / 100);
  const stopIllustrative = Math.round(lastCloseCents * 0.98);
  const perShare = Math.max(1, lastCloseCents - stopIllustrative);
  const sharesAt1R = Math.floor(riskBudget / perShare);

  return (
    <section className="rounded-xl border border-[var(--border)] bg-[var(--paper-elevated)] p-3 sm:p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-[family-name:var(--font-fraunces)] text-lg">Trade plan</h2>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-soft)]">
          Process before outcome
        </span>
      </div>
      <p className="mt-1 text-xs text-[var(--ink-soft)]">
        Pros commit bias, invalidation, and risk before the next bar — Wait is a full plan.
      </p>

      <fieldset className="mt-3">
        <legend className="text-xs font-semibold text-[var(--ink-soft)]">Bias</legend>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {(["bullish", "bearish", "neutral"] as TradeBias[]).map((b) => (
            <button
              key={b}
              type="button"
              className={`rounded-full px-3 py-1 text-xs capitalize ${
                plan.bias === b
                  ? "bg-[var(--lime)] text-[var(--lime-ink)]"
                  : "border border-[var(--border)]"
              }`}
              aria-pressed={plan.bias === b}
              onClick={() => onChange({ ...plan, bias: b })}
            >
              {b}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-3">
        <legend className="text-xs font-semibold text-[var(--ink-soft)]">Action</legend>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {(
            [
              ["wait", "Wait"],
              ["plan_buy", "Plan buy"],
              ["plan_sell", "Plan sell"],
            ] as [DecisionKind, string][]
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={`rounded-full px-3 py-1 text-xs ${
                plan.kind === k
                  ? "bg-[var(--ink)] text-[var(--lime)]"
                  : "border border-[var(--border)]"
              }`}
              aria-pressed={plan.kind === k}
              onClick={() => onChange({ ...plan, kind: k })}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="mt-3 block text-xs font-semibold text-[var(--ink-soft)]">
        Invalidation (what proves you wrong?)
        <input
          className="mt-1 w-full rounded-lg border border-[var(--border)] bg-transparent px-2 py-1.5 text-sm font-normal text-[var(--ink)]"
          value={plan.invalidation}
          onChange={(e) => onChange({ ...plan, invalidation: e.target.value })}
          placeholder="e.g. A close below the prior session low"
        />
      </label>

      <label className="mt-3 block text-xs font-semibold text-[var(--ink-soft)]">
        Max risk % of virtual equity
        <input
          type="number"
          min={0.1}
          max={5}
          step={0.1}
          className="mt-1 w-full rounded-lg border border-[var(--border)] bg-transparent px-2 py-1.5 font-mono text-sm font-normal text-[var(--ink)]"
          value={plan.maxRiskPct}
          onChange={(e) => onChange({ ...plan, maxRiskPct: Number(e.target.value) || 1 })}
        />
      </label>

      <p className="mt-2 font-mono text-[11px] tabular-nums text-[var(--ink-soft)]">
        Risk budget ≈ ${(riskBudget / 100).toFixed(2)} · ~{sharesAt1R} shares if stop ≈{" "}
        ${(stopIllustrative / 100).toFixed(2)} (illustrative 2% stop, not advice)
      </p>

      <label className="mt-3 block text-xs font-semibold text-[var(--ink-soft)]">
        Reason (required)
        <textarea
          className="mt-1 min-h-[72px] w-full rounded-lg border border-[var(--border)] bg-transparent px-2 py-1.5 text-sm font-normal text-[var(--ink)]"
          value={plan.reason}
          onChange={(e) => onChange({ ...plan, reason: e.target.value })}
          placeholder="I am waiting because…"
        />
      </label>
    </section>
  );
}
