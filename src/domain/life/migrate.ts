import { emptyNarrative } from "./narrative/runtime";
import type { LifeState, PlayerLife } from "./types";
import { LIFE_ENGINE_VERSION } from "./types";

function defaultPlayerExtras(): Pick<
  PlayerLife,
  | "debtMinor"
  | "energy"
  | "reputation"
  | "monthlyIncomeMinor"
  | "monthlyExpensesMinor"
  | "ownedBusinesses"
  | "storyFlags"
  | "completedStories"
  | "decisionHistory"
> {
  return {
    debtMinor: 0,
    energy: 70,
    reputation: 50,
    monthlyIncomeMinor: 0,
    monthlyExpensesMinor: 0,
    ownedBusinesses: [],
    storyFlags: {},
    completedStories: [],
    decisionHistory: [],
  };
}

/** Upgrade legacy world saves to narrative-capable LifeState v2. */
export function migrateLifeState(raw: unknown): LifeState | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Partial<LifeState> & { version?: number; player?: Partial<PlayerLife> };
  if (!s.world?.seed || !s.ledger || !s.player) return null;

  const extras = defaultPlayerExtras();
  const player: PlayerLife = {
    displayName: s.player.displayName ?? "Alex",
    scenarioId: s.player.scenarioId ?? s.world.scenarioId,
    goals: s.player.goals ?? [],
    hoursAvailableToday: s.player.hoursAvailableToday ?? 8,
    skillLevels: s.player.skillLevels ?? {
      literacy: 0.1,
      labour: 0.1,
      enterprise: 0.05,
      markets: 0.05,
    },
    employmentStatus: s.player.employmentStatus ?? "unemployed",
    nextBillDay: s.player.nextBillDay ?? 4,
    nextBillAmountMinor: s.player.nextBillAmountMinor ?? 800,
    nextBillLabel: s.player.nextBillLabel ?? "Essential costs",
    debtMinor: s.player.debtMinor ?? extras.debtMinor,
    energy: s.player.energy ?? extras.energy,
    reputation: s.player.reputation ?? extras.reputation,
    monthlyIncomeMinor: s.player.monthlyIncomeMinor ?? extras.monthlyIncomeMinor,
    monthlyExpensesMinor: s.player.monthlyExpensesMinor ?? extras.monthlyExpensesMinor,
    ownedBusinesses: s.player.ownedBusinesses ?? extras.ownedBusinesses,
    storyFlags: s.player.storyFlags ?? extras.storyFlags,
    completedStories: s.player.completedStories ?? extras.completedStories,
    decisionHistory: s.player.decisionHistory ?? extras.decisionHistory,
  };

  return {
    version: 2,
    world: {
      ...s.world,
      engineVersion: LIFE_ENGINE_VERSION,
      scenarioId: s.world.scenarioId,
    },
    player,
    ledger: s.ledger,
    cashMinor: s.cashMinor ?? 0,
    savingsMinor: s.savingsMinor ?? 0,
    lastExplanation: s.lastExplanation ?? null,
    activeEvent: s.activeEvent ?? null,
    history: s.history ?? [],
    appliedRequestIds: s.appliedRequestIds ?? [],
    narrative: s.narrative ?? emptyNarrative(),
    episodePlayback: s.episodePlayback,
  };
}
