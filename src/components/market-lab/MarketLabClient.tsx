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

export function MarketLabClient() {
  const lab = useLabStore();
  const progress = useMiguelStore();
  const [reason, setReason] = useState("");
  const [conceptAnswer, setConceptAnswer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reflection, setReflection] = useState("");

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

  return (
    <div className="space-y-6">
      <header className="rounded-[2rem] border border-[var(--border)] bg-[var(--paper-elevated)] p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--teal)]">
          Miguel Market Lab
        </p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-[family-name:var(--font-fraunces)] text-3xl text-[var(--ink)] sm:text-4xl">
            {lab.meta.symbol}
            <span className="ml-2 text-lg font-normal text-[var(--ink-soft)] sm:text-xl">
              {lab.meta.name}
            </span>
          </h1>
          {visible.candles.length ? (
            <p className="font-mono text-2xl font-semibold tabular-nums text-[var(--ink)]">
              {formatMoney(visible.candles[visible.candles.length - 1]!.closeCents)}
              <span className="ml-2 text-sm font-normal text-[var(--ink-soft)]">last visible</span>
            </p>
          ) : null}
        </div>
        <p className="mt-3 max-w-2xl text-sm text-[var(--ink-soft)]">
          Make the market an instructor. Observe → explain → decide (Wait is valid) → reveal →
          reflect. Seed {lab.meta.seed} · engine {lab.meta.engineVersion}. Decisions never rewrite
          future prices. Chart chrome is educational — not a brokerage terminal.
        </p>
        <p className="mt-3 text-xs font-semibold text-[var(--success)]">
          Fictional prices · Virtual money · No real-money trading · No leverage
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-full border border-[var(--border)] px-4 py-2 text-sm"
            onClick={() => startNewScenario({ seed: lab.meta.seed })}
          >
            Replay this seed
          </button>
          <button
            type="button"
            className="rounded-full bg-[var(--ink)] px-4 py-2 text-sm text-[var(--lime)]"
            onClick={() => startNewScenario()}
          >
            New random seed
          </button>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          <FictionalPriceChart candles={visible.candles} symbol={lab.meta.symbol} />
          <NewsCard event={latestNews} />

          <section className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4">
            <h2 className="font-[family-name:var(--font-fraunces)] text-xl">Literacy check</h2>
            <p className="mt-2 text-sm text-[var(--ink-soft)]">
              On a typical price chart, what does the vertical axis show?
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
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
            {conceptAnswer ? (
              <p className="mt-2 text-sm text-[var(--ink-soft)]" role="status">
                {conceptAnswer === "Price"
                  ? "Correct — vertical is price; horizontal is time."
                  : "Not quite — revisit Day 4 axes if needed."}
              </p>
            ) : null}
          </section>

          <section className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4">
            <h2 className="font-[family-name:var(--font-fraunces)] text-xl">Your decision</h2>
            <p className="mt-2 text-sm text-[var(--ink-soft)]">
              Session {lab.revealedSession + 1} is visible. What might change next? Must price move a
              certain way? Choose Wait, or plan a trade if unlocked — and write why.
            </p>
            <label className="mt-3 block text-sm">
              Reason (required)
              <textarea
                className="mt-1 min-h-24 w-full rounded-2xl border border-[var(--border)] bg-transparent px-3 py-2"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="I am waiting because…"
              />
            </label>
            {error ? (
              <p className="mt-2 text-sm text-[var(--danger)]" role="alert">
                {error}
              </p>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                className="rounded-full bg-[var(--lime)] px-4 py-2 text-sm font-semibold text-[var(--lime-ink)]"
                onClick={() => {
                  try {
                    updateLabState((s) => {
                      let next = recordDecision(s, "wait", reason);
                      const score = scoreDecision({
                        kind: "wait",
                        reasonLength: reason.trim().length,
                        conceptOk: conceptAnswer === "Price",
                        followedRiskRule: true,
                        reflectionLength: 0,
                      });
                      next = {
                        ...next,
                        skills: bumpSkill(
                          bumpSkill(next.skills, "reflection", score * 0.08),
                          "market_basics",
                          0.03,
                        ),
                      };
                      return revealNextSession(next);
                    });
                    setError(null);
                    setReason("");
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Could not record decision");
                  }
                }}
              >
                Wait · then reveal next session
              </button>
              <button
                type="button"
                className="rounded-full border border-[var(--border)] px-4 py-2 text-sm"
                onClick={() => {
                  try {
                    updateLabState((s) => revealNextSession(s));
                    setError(null);
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Reveal failed");
                  }
                }}
              >
                Reveal next session only
              </button>
            </div>
            <p className="mt-3 text-xs text-[var(--ink-soft)]">
              Last visible close {formatMoney(visible.lastCloseCents)}. Pressing reveal advances the
              seeded path — it does not peek into a hidden live feed.
            </p>
          </section>

          {lab.lastFeedback ? (
            <section className="rounded-3xl border border-[var(--border)] bg-[var(--ink)] p-4 text-[var(--paper)]">
              <h2 className="font-[family-name:var(--font-fraunces)] text-xl">Reveal</h2>
              <p className="mt-2 text-sm text-[color-mix(in_oklab,var(--paper)_85%,transparent)]">
                {lab.lastFeedback}
              </p>
              <label className="mt-4 block text-sm">
                Reflect (optional, improves learning score)
                <textarea
                  className="mt-1 min-h-20 w-full rounded-2xl border border-[color-mix(in_oklab,white_20%,transparent)] bg-transparent px-3 py-2"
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
        </div>

        <div className="space-y-4">
          <CoachPanel feedback={lab.lastFeedback} skills={lab.skills} />
          <PortfolioPanel state={lab} />
          <OrderTicket state={lab} unlocked={ordersUnlocked} />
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
            <p className="rounded-3xl border border-dashed border-[var(--border)] p-4 text-sm text-[var(--ink-soft)]">
              Candle builder unlocks after Day 6 (or candle skill progress). Complete axes and line
              reading first.
            </p>
          )}
          <p className="text-xs text-[var(--ink-soft)]">
            Lab level {level}/5 · Progress saved as {`miguel365.marketlab.v1`} on this device.
          </p>
        </div>
      </div>
    </div>
  );
}
