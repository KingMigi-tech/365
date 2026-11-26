"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { applyLifeAction } from "@/domain/life/engine";
import { formatMoneyMinor, netWorthPreview } from "@/domain/life/ledger";
import { SCENARIO_PRESETS } from "@/domain/life/scenarios";
import { switchWorldScenario, updateWorldState } from "@/domain/life/store";
import type { ScenarioId } from "@/domain/life/types";
import { useWorldStore } from "@/domain/life/use-world-store";
import { resolveScene } from "@/domain/life/visual/resolve";
import { CinematicSceneFrame } from "@/components/world/visual/CinematicSceneFrame";
import { PortraitFallback } from "@/components/world/visual/PortraitFallback";
import { SavedLives } from "./SavedLives";

export function WorldClient() {
  const router = useRouter();
  const life = useWorldStore();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [scenario, setScenario] = useState<ScenarioId>("connected_lives");

  if (!life) {
    return (
      <div className="space-y-6">
        <header className="rounded-[2rem] border border-[var(--border)] bg-[var(--paper-elevated)] p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--teal)]">
            The Journey · My Life
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-fraunces)] text-3xl text-[var(--ink)] sm:text-4xl">
            Live a life. Make decisions. Understand money.
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[var(--ink-soft)]">
            Fictional city, fictional currency, non-withdrawable balances. World days advance only when
            you act — not when you close the app. The 365 Challenge and Market Lab stay separate
            learning tracks.
          </p>
        </header>

        <section className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5">
          <h2 className="font-[family-name:var(--font-fraunces)] text-xl">Choose a starting circumstance</h2>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">
            Role-play starts — not judgments. Wealth and struggle can both teach resilience.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {SCENARIO_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setScenario(p.id)}
                className={`rounded-2xl border p-4 text-left transition ${
                  scenario === p.id
                    ? "border-[var(--lime)] bg-[color-mix(in_oklab,var(--lime)_16%,transparent)]"
                    : "border-[var(--border)] hover:bg-[var(--paper)]"
                }`}
              >
                <p className="font-semibold text-[var(--ink)]">{p.title}</p>
                <p className="mt-1 text-xs text-[var(--ink-soft)]">{p.blurb}</p>
                <p className="mt-2 font-mono text-sm tabular-nums text-[var(--teal)]">
                  Start ${(p.startingCashMinor / 100).toFixed(2)} MGL
                </p>
              </button>
            ))}
          </div>
          <label className="mt-4 block text-sm">
            Display name (optional)
            <input
              className="mt-1 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex"
            />
          </label>
          <button
            type="button"
            className="btn-inverse mt-4 rounded-full px-5 py-2.5 text-sm font-semibold"
            onClick={() => {
              try {
                switchWorldScenario(scenario, { displayName: name || undefined, seed: 365010 });
                setError(null);
                if (scenario === "connected_lives") router.push("/world/episode");
              } catch (e) { setError(e instanceof Error ? e.message : "Could not open this life."); }
            }}
          >
            Enter the fictional city
          </button>
          {error && <p role="alert">{error}</p>}
          <p className="mt-3 text-xs text-[var(--ink-soft)]">
            Play:{" "}
            <Link href="/world/episode" className="text-[var(--teal)] underline">
              Episode 01
            </Link>
            {" · "}
            <Link href="/world/demo" className="text-[var(--teal)] underline">
              plate demo
            </Link>
            {" · "}
            <Link href="/world/characters" className="text-[var(--teal)] underline">
              characters
            </Link>
            .
          </p>
        </section>
      </div>
    );
  }

  const event = life.activeEvent;
  const nw = netWorthPreview(life.cashMinor, life.savingsMinor);
  const scene = resolveScene(life);

  return (
    <div className="space-y-4 pb-8">
      <SavedLives current={life.world.scenarioId} />
      {life.narrative.activeStoryId === "A01" && (
        <Link href="/world/episode" className="block rounded-2xl border border-[var(--teal)] bg-[var(--teal-deep)] p-6 text-white">
          <span className="text-xs uppercase tracking-[.2em]">Continue Episode 01</span>
          <h2 className="mt-2 font-[family-name:var(--font-fraunces)] text-3xl">The Last Hundred</h2>
          <p className="mt-2">Return to the room. Your choices and your place in the story are saved.</p>
        </Link>
      )}
      <header className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--teal)]">
            My Life · World day {life.world.simulatedDay}
          </p>
          <h1 className="font-[family-name:var(--font-fraunces)] text-2xl text-[var(--ink)]">
            {life.player.displayName}
            <span className="ml-2 text-base font-normal text-[var(--ink-soft)]">
              {SCENARIO_PRESETS.find((s) => s.id === life.world.scenarioId)?.title}
            </span>
          </h1>
        </div>
        <div className="font-mono text-sm tabular-nums text-[var(--ink)]">
          <p>
            Cash <span className="text-lg font-semibold">{formatMoneyMinor(life.cashMinor)}</span>
          </p>
          <p className="text-[var(--ink-soft)]">
            Savings {formatMoneyMinor(life.savingsMinor)} · Debt{" "}
            {formatMoneyMinor(life.player.debtMinor)} · NW {formatMoneyMinor(nw - life.player.debtMinor)}
          </p>
          <p className="text-xs text-[var(--ink-soft)]">
            Hours {life.player.hoursAvailableToday} · Energy {life.player.energy} · Rep{" "}
            {life.player.reputation} · Stories {life.player.completedStories.length}/5 playable
          </p>
        </div>
      </header>

      <section className="rounded-xl border border-[var(--border)] bg-[var(--paper-elevated)] px-4 py-3 text-sm">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
          Goals
        </p>
        <ul className="mt-1 list-disc pl-5 text-[var(--ink)]">
          {life.player.goals.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-[var(--ink-soft)]">
          Next obligation (day {life.player.nextBillDay}): {life.player.nextBillLabel} — $
          {(life.player.nextBillAmountMinor / 100).toFixed(2)}
        </p>
        {life.player.completedStories.length ? (
          <p className="mt-2 text-xs text-[var(--teal)]">
            Completed beats: {life.player.completedStories.join(", ")}
            {life.narrative.activeStoryId
              ? ` · Now: ${life.narrative.activeStoryId}`
              : ""}
          </p>
        ) : life.narrative.activeStoryId ? (
          <p className="mt-2 text-xs text-[var(--teal)]">Active story: {life.narrative.activeStoryId}</p>
        ) : null}
      </section>

      <p className="text-xs text-[var(--success)]">
        Fictional · Non-withdrawable · Not tax/investment advice · Seed {life.world.seed} · engine{" "}
        {life.world.engineVersion}
      </p>

      {life.lastExplanation ? (
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4 text-[var(--ink)]">
          <h2 className="font-[family-name:var(--font-fraunces)] text-lg">Why did this happen?</h2>
          <p className="mt-1 font-semibold">{life.lastExplanation.headline}</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--ink-soft)]">
            {life.lastExplanation.details.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
          {life.lastExplanation.academyHint ? (
            <p className="mt-3 text-xs text-[var(--lime)]">
              {life.lastExplanation.academyHint}{" "}
              <Link href="/progress" className="underline">
                Open Journey / Academy
              </Link>
            </p>
          ) : null}
        </section>
      ) : null}

      {scene?.imageSrc ? (
        <CinematicSceneFrame
          imageSrc={scene.imageSrc}
          imageAlt={scene.caption}
          hud={{
            dayLabel: `World day ${life.world.simulatedDay}`,
            cashLabel: formatMoneyMinor(life.cashMinor),
            debtLabel:
              life.player.debtMinor > 0
                ? `Debt ${formatMoneyMinor(life.player.debtMinor)}`
                : undefined,
            caption: scene.caption,
          }}
        />
      ) : scene ? (
        <PortraitFallback
          scene={scene}
          dayLabel={`World day ${life.world.simulatedDay}`}
          cashLabel={formatMoneyMinor(life.cashMinor)}
          debtLabel={
            life.player.debtMinor > 0
              ? `Debt ${formatMoneyMinor(life.player.debtMinor)}`
              : undefined
          }
        />
      ) : null}

      {event ? (
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4 sm:p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--cyan)]">
            Today&apos;s situation
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-fraunces)] text-xl">{event.title}</h2>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">{event.body}</p>
          <p className="mt-2 text-xs text-[var(--teal)]">Learn: {event.educationalObjective}</p>
          {error ? (
            <p className="mt-3 text-sm text-[var(--danger)]" role="alert">
              {error}
            </p>
          ) : null}
          <div className="mt-4 grid gap-2">
            {event.choices.map((c) => (
              <button
                key={c.id}
                type="button"
                className="rounded-xl border border-[var(--border)] p-3 text-left hover:border-[var(--lime)] hover:bg-[color-mix(in_oklab,var(--lime)_10%,transparent)]"
                onClick={() => {
                  try {
                    updateWorldState((s) =>
                      applyLifeAction(s, {
                        type: "choose",
                        choiceId: c.id,
                        requestId: `c_${s.world.simulatedDay}_${c.id}_${Date.now()}`,
                      }),
                    );
                    setError(null);
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Action failed");
                  }
                }}
              >
                <p className="font-semibold text-[var(--ink)]">{c.label}</p>
                <p className="mt-1 text-xs text-[var(--ink-soft)]">{c.summary}</p>
                <p className="mt-1 text-[11px] text-[var(--ink-soft)]">
                  Cost now ${(c.costMinor / 100).toFixed(2)} · {c.hoursCost}h · {c.riskNote}
                </p>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <button
          type="button"
          className="rounded-full bg-[var(--lime)] px-4 py-2 text-sm font-semibold text-[var(--lime-ink)]"
          onClick={() => {
            updateWorldState((s) =>
              applyLifeAction(s, {
                type: "continue_day",
                requestId: `cont_${s.world.simulatedDay}_${Date.now()}`,
              }),
            );
          }}
        >
          Continue Day
        </button>
      )}

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4">
        <h2 className="font-[family-name:var(--font-fraunces)] text-lg">What&apos;s happening to my money?</h2>
        <p className="mt-1 text-xs text-[var(--ink-soft)]">
          Immutable ledger · integer cents · next bill day {life.player.nextBillDay}:{" "}
          {life.player.nextBillLabel} (${(life.player.nextBillAmountMinor / 100).toFixed(2)})
        </p>
        <ul className="mt-3 max-h-56 space-y-2 overflow-y-auto text-sm">
          {[...life.ledger].reverse().map((e) => (
            <li key={e.id} className="rounded-lg border border-[var(--border)] px-3 py-2 font-mono text-xs">
              <span className="text-[var(--ink-soft)]">D{e.simulatedDay}</span>{" "}
              <span className="text-[var(--ink)]">{e.memo}</span>{" "}
              <span className="text-[var(--teal)]">${(e.amountMinor / 100).toFixed(2)}</span>
              <span className="text-[var(--ink-soft)]">
                {" "}
                ({e.debitAccountId}→{e.creditAccountId})
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap gap-2">
        <Link href="/lab" className="rounded-full border border-[var(--border)] px-4 py-2 text-sm">
          Market Lab
        </Link>
        <Link href="/" className="rounded-full border border-[var(--border)] px-4 py-2 text-sm">
          Today / Academy
        </Link>
        <Link href="/settings" className="rounded-full border border-[var(--border)] px-4 py-2 text-sm">
          Backup &amp; reset in Settings
        </Link>
      </div>
    </div>
  );
}
