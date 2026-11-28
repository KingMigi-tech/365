"use client";

import { useMemo, useState } from "react";
import { OhlcCandleBuilder } from "@/components/OhlcCandleBuilder";
import {
  formatMoney,
  recordDecision,
  revealNextSession,
  visibleScenario,
} from "@/lib/market-lab/engine";
import { bumpSkill, labLevelFromProgress, scoreDecision } from "@/lib/market-lab/learning";
import { startNewScenario, updateLabState } from "@/lib/market-lab/scenario-store";
import { useLabStore } from "@/lib/market-lab/use-lab-store";
import { useMiguelStore } from "@/lib/progress/use-store";
import { CoachPanel } from "./CoachPanel";
import { FictionalPriceChart } from "./FictionalPriceChart";
import { NewsCard } from "./NewsCard";
import { OrderTicket } from "./OrderTicket";
import { PortfolioPanel } from "./PortfolioPanel";
import { TradePlanCard, type TradePlanDraft } from "./TradePlanCard";

const defaultPlan = (): TradePlanDraft => ({
  bias: "neutral",
  invalidation: "",
  maxRiskPct: 1,
  kind: "wait",
  reason: "",
});

export function MarketLabClient() {
  const lab = useLabStore();
  const progress = useMiguelStore();
  const [plan, setPlan] = useState<TradePlanDraft>(defaultPlan);
  const [conceptAnswer, setConceptAnswer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reflection, setReflection] = useState("");
  const [playhead, setPlayhead] = useState<number | null>(null);
  const [coachOpen, setCoachOpen] = useState(false);
  const [newsReaction, setNewsReaction] = useState<"confirm" | "ignore" | "reverse" | null>(null);
  const [livePriceCents, setLivePriceCents] = useState<number | null>(null);
  const [tapeLive, setTapeLive] = useState(false);
  /** Auto-advance to the next session when the live tape finishes printing. */
  const [streamOn, setStreamOn] = useState(true);

  const maxDay = useMemo(() => {
    const completed = Object.values(progress.dayProgress).filter((p) => p.status === "completed");
    return completed.reduce((m, p) => Math.max(m, p.day), 0);
  }, [progress.dayProgress]);

  const level = labLevelFromProgress({ maxCompletedDay: maxDay, skills: lab.skills });
  const visible = visibleScenario(lab);
  const latestNews =
    visible.news.filter((n) => n.session === lab.revealedSession).at(-1) ?? null;

  const ordersUnlocked = level >= 3;
  const candlesUnlocked = level >= 1 || maxDay >= 6;
  const lastClose = visible.lastCloseCents;
  const markPrice = livePriceCents ?? lastClose;
  const equity = lab.portfolio.cashCents + lab.portfolio.shares * markPrice;

  function commitPlanAndReveal() {
    try {
      updateLabState((s) => {
        let next = recordDecision(s, plan.kind, plan.reason, {
          bias: plan.bias,
          invalidation: plan.invalidation,
          maxRiskPct: plan.maxRiskPct,
          hypothesis: plan.bias,
        });
        const score = scoreDecision({
          kind: plan.kind,
          reasonLength: plan.reason.trim().length,
          conceptOk: conceptAnswer === "Price",
          followedRiskRule: plan.maxRiskPct > 0 && plan.maxRiskPct <= 2,
          reflectionLength: 0,
          hasTradePlan: true,
          invalidationLength: plan.invalidation.trim().length,
          maxRiskPct: plan.maxRiskPct,
        });
        next = {
          ...next,
          skills: bumpSkill(
            bumpSkill(
              bumpSkill(next.skills, "reflection", score * 0.06),
              "risk",
              plan.invalidation.trim().length >= 12 ? 0.04 : 0.01,
            ),
            "market_basics",
            0.02,
          ),
        };
        return revealNextSession(next);
      });
      setError(null);
      setPlan((p) => ({ ...p, reason: "", invalidation: "" }));
      setNewsReaction(null);
      setCoachOpen(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not record plan");
    }
  }

  function revealOnly() {
    try {
      updateLabState((s) => revealNextSession(s));
      setError(null);
      setCoachOpen(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Reveal failed");
    }
  }

  function streamAdvance() {
    try {
      updateLabState((s) => revealNextSession(s));
      setError(null);
      setPlayhead(null);
    } catch {
      /* at end of scenario — chart will loop the last path */
    }
  }

  const canStreamMore = lab.revealedSession < lab.candles.length - 1;

  return (
    <div className="relative pb-28 lg:pb-6">
      {/* Compact terminal header */}
      <header className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--teal)]">
            Market Lab
          </p>
          <h1 className="truncate font-[family-name:var(--font-fraunces)] text-2xl text-[var(--ink)] sm:text-3xl">
            {lab.meta.symbol}{" "}
            <span className="text-base font-normal text-[var(--ink-soft)]">{lab.meta.name}</span>
          </h1>
        </div>
        <p className="font-mono text-2xl font-semibold tabular-nums text-[var(--ink)]">
          {formatMoney(markPrice)}
          {tapeLive ? (
            <span className="ml-2 align-middle text-[10px] font-semibold uppercase tracking-wider text-[var(--cyan)]">
              Live
            </span>
          ) : null}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs"
            onClick={() => startNewScenario({ seed: lab.meta.seed })}
          >
            Replay seed
          </button>
          <button
            type="button"
            className="btn-inverse rounded-full px-3 py-1.5 text-xs"
            onClick={() => {
              startNewScenario();
              setPlan(defaultPlan());
            }}
          >
            New random seed
          </button>
          <button
            type="button"
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              streamOn
                ? "on-lime bg-[var(--lime)] text-[var(--lime-ink)]"
                : "border border-[var(--border)]"
            }`}
            aria-pressed={streamOn}
            onClick={() => setStreamOn((v) => !v)}
            title="When on, each finished bar auto-reveals the next session so the market keeps moving"
          >
            {streamOn ? "Stream on" : "Stream off"}
          </button>
          <button
            type="button"
            className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs lg:hidden"
            onClick={() => setCoachOpen(true)}
          >
            Coach
          </button>
        </div>
      </header>

      {/* Chart-first workspace ~70% */}
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.85fr)] lg:items-start">
        <div className="min-h-[360px] lg:min-h-[520px]">
          <FictionalPriceChart
            candles={visible.candles}
            symbol={lab.meta.symbol}
            playheadIndex={playhead ?? visible.candles.length - 1}
            onPlayheadChange={setPlayhead}
            loopTape={!streamOn || !canStreamMore}
            onLivePrice={(cents, live) => {
              setLivePriceCents(cents);
              setTapeLive(live);
            }}
            onTapeComplete={() => {
              if (streamOn && canStreamMore) streamAdvance();
            }}
          />
        </div>

        <aside className="space-y-3">
          <div className="hidden lg:block">
            <CoachPanel feedback={lab.lastFeedback} skills={lab.skills} />
          </div>
          <TradePlanCard
            plan={plan}
            onChange={setPlan}
            equityCents={equity}
            lastCloseCents={markPrice}
          />
          {error ? (
            <p className="text-sm text-[var(--danger)]" role="alert">
              {error}
            </p>
          ) : null}
          <div className="hidden space-y-3 lg:block">
            <NewsCard event={latestNews} />
            {lab.lastFeedback && latestNews ? (
              <section className="rounded-xl border border-[var(--border)] p-3 text-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-soft)]">
                  News vs price
                </p>
                <p className="mt-1 text-[var(--ink-soft)]">
                  Did the new bar confirm, ignore, or reverse the headline?
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(["confirm", "ignore", "reverse"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      className={`rounded-full px-3 py-1 text-xs capitalize ${
                        newsReaction === r
                          ? "bg-[var(--lime)] text-[var(--lime-ink)]"
                          : "border border-[var(--border)]"
                      }`}
                      onClick={() => {
                        setNewsReaction(r);
                        updateLabState((s) => ({
                          ...s,
                          skills: bumpSkill(s.skills, "market_basics", 0.03),
                        }));
                      }}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </section>
            ) : null}
            <PortfolioPanel state={lab} />
            <OrderTicket state={lab} unlocked={ordersUnlocked} />
          </div>
        </aside>
      </div>

      {/* Sticky decision bar */}
      <div data-lab-actionbar className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[color-mix(in_oklab,var(--paper)_92%,transparent)] px-3 py-3 backdrop-blur-md lg:static lg:mt-3 lg:rounded-xl lg:border lg:bg-[var(--paper-elevated)] lg:backdrop-blur-none">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
          <p className="mr-auto text-xs text-[var(--ink-soft)]">
            Session {lab.revealedSession + 1} visible · seed {lab.meta.seed} · engine{" "}
            {lab.meta.engineVersion}
          </p>
          <button
            type="button"
            className="rounded-full bg-[var(--lime)] px-4 py-2 text-sm font-semibold text-[var(--lime-ink)]"
            onClick={commitPlanAndReveal}
          >
            Wait · then reveal next session
          </button>
          <button
            type="button"
            className="rounded-full border border-[var(--border)] px-4 py-2 text-sm"
            onClick={revealOnly}
          >
            Reveal next session only
          </button>
        </div>
        {error ? (
          <p className="mx-auto mt-2 max-w-6xl text-sm text-[var(--danger)] lg:hidden" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      {/* Below-fold teaching */}
      <div className="mt-4 space-y-3 lg:mt-6">

        <section className="rounded-xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4">
          <h2 className="font-[family-name:var(--font-fraunces)] text-lg">Literacy check</h2>
          <p className="mt-1 text-sm text-[var(--ink-soft)]">
            On a typical price chart, what does the vertical axis show?
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {["Price", "Trader names", "Guaranteed profit"].map((opt) => (
              <button
                key={opt}
                type="button"
                className={`rounded-full px-3 py-1.5 text-xs ${
                  conceptAnswer === opt
                    ? "bg-[var(--lime)] text-[var(--lime-ink)]"
                    : "border border-[var(--border)]"
                }`}
                onClick={() => {
                  setConceptAnswer(opt);
                  if (opt === "Price") {
                    updateLabState((s) => ({
                      ...s,
                      skills: bumpSkill(s.skills, "charts", 0.05),
                    }));
                  }
                }}
              >
                {opt}
              </button>
            ))}
          </div>
        </section>

        {lab.lastFeedback ? (
          <section className="panel-inverse rounded-xl border border-[var(--border)] p-4">
            <h2 className="font-[family-name:var(--font-fraunces)] text-xl">Reveal</h2>
            <p className="mt-2 text-sm text-[color-mix(in_oklab,var(--paper)_85%,transparent)]">
              {lab.lastFeedback}
            </p>
            <label className="mt-4 block text-sm">
              Reflect (optional)
              <textarea
                className="mt-1 min-h-20 w-full rounded-xl border border-[color-mix(in_oklab,white_20%,transparent)] bg-transparent px-3 py-2"
                value={reflection}
                onChange={(e) => setReflection(e.target.value)}
                placeholder="What did the outcome prove — and what did it not prove?"
              />
            </label>
            <button
              type="button"
              className="mt-3 rounded-full bg-[var(--lime)] px-4 py-2 text-sm font-semibold text-[var(--lime-ink)]"
              onClick={() => {
                if (reflection.trim().length < 12) return;
                updateLabState((s) => ({
                  ...s,
                  skills: bumpSkill(s.skills, "reflection", 0.06),
                  journal: [
                    ...s.journal,
                    {
                      id: `j_${Date.now().toString(36)}`,
                      at: new Date().toISOString(),
                      text: reflection.trim(),
                      session: s.revealedSession,
                    },
                  ],
                  phase: "nextSession",
                }));
                setReflection("");
              }}
            >
              Save reflection
            </button>
          </section>
        ) : null}

        <div className="grid gap-3 lg:hidden">
          <NewsCard event={latestNews} />
          <PortfolioPanel state={lab} />
          <OrderTicket state={lab} unlocked={ordersUnlocked} />
        </div>

        {candlesUnlocked ? (
          <div className="space-y-2">
            <h2 className="font-[family-name:var(--font-fraunces)] text-xl">Candle builder</h2>
            <OhlcCandleBuilder
              onValidComplete={() =>
                updateLabState((s) => ({
                  ...s,
                  skills: bumpSkill(s.skills, "candles", 0.08),
                }))
              }
            />
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-[var(--border)] p-4 text-sm text-[var(--ink-soft)]">
            Candle builder unlocks after Day 6 (or candle skill progress).
          </p>
        )}

        <p className="text-xs text-[var(--ink-soft)]">
          Lab level {level}/5 · Saved as miguel365.marketlab.v1 · Chart is educational chrome, not a
          brokerage.
        </p>
      </div>

      {/* Mobile coach bottom sheet */}
      {coachOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            className="absolute inset-0 bg-black/50"
            aria-label="Dismiss coach"
            onClick={() => setCoachOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[70vh] overflow-y-auto">
            <CoachPanel
              feedback={lab.lastFeedback}
              skills={lab.skills}
              compact
              onClose={() => setCoachOpen(false)}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
