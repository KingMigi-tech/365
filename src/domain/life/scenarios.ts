import { createLedgerEntry } from "./ledger";
import { emptyNarrative, startStory } from "./narrative/runtime";
import type { LifeState, ScenarioId } from "./types";
import { LIFE_ENGINE_VERSION } from "./types";

export type ScenarioPreset = {
  id: ScenarioId;
  title: string;
  blurb: string;
  startingCashMinor: number;
  nextBillDay: number;
  nextBillAmountMinor: number;
  nextBillLabel: string;
  goals: string[];
  defaultName: string;
};

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: "connected_lives",
    title: "Connected Lives (Chapter 1)",
    blurb:
      "Start with $100. Five intertwined stories — survival, work, a stall, and a first virtual share. Every choice leaves a fingerprint.",
    startingCashMinor: 10_000,
    nextBillDay: 4,
    nextBillAmountMinor: 8_000,
    nextBillLabel: "Room share",
    goals: [
      "Keep a communication line if you can",
      "Survive rent without magical income",
      "Learn that markets wait; bills do not",
    ],
    defaultName: "Alex",
  },
  {
    id: "ten_dollar_start",
    title: "The $10 Start",
    blurb: "Minimal cushion, urgent expenses, opportunities that take effort. Classic vertical slice.",
    startingCashMinor: 1_000,
    nextBillDay: 4,
    nextBillAmountMinor: 800,
    nextBillLabel: "Essential food & transport",
    goals: ["Reach a small cash buffer", "Understand needs vs wants", "Earn without burning out"],
    defaultName: "Alex",
  },
  {
    id: "new_professional",
    title: "The New Professional",
    blurb: "A first salary, rent, and taxes. Learn payslips, emergency funds, and budgeting.",
    startingCashMinor: 500_000,
    nextBillDay: 3,
    nextBillAmountMinor: 120_000,
    nextBillLabel: "Monthly rent (fictional)",
    goals: ["Build an emergency buffer", "Track net vs gross pay", "Avoid lifestyle creep"],
    defaultName: "Jordan",
  },
];

export function getScenario(id: ScenarioId): ScenarioPreset {
  const s = SCENARIO_PRESETS.find((p) => p.id === id);
  if (!s) throw new Error(`Unknown scenario: ${id}`);
  return s;
}

export function createInitialLifeState(args: {
  scenarioId: ScenarioId;
  seed: number;
  displayName?: string;
}): LifeState {
  const preset = getScenario(args.scenarioId);
  const worldId = `w_${args.seed.toString(36)}_${args.scenarioId}`;
  const opening = createLedgerEntry({
    worldId,
    simulatedDay: 0,
    currency: "MGL",
    amountMinor: preset.startingCashMinor,
    debitAccountId: "equity",
    creditAccountId: "cash",
    sourceActionId: "scenario_start",
    idempotencyKey: `${worldId}:start`,
    category: "opening_balance",
    memo: `Opening cash for ${preset.title}`,
  });

  let state: LifeState = {
    version: 2,
    world: {
      worldId,
      scenarioId: args.scenarioId,
      seed: args.seed,
      simulatedDay: 1,
      engineVersion: LIFE_ENGINE_VERSION,
      currency: "MGL",
      economicIndicators: {
        inflationIndex: 100,
        borrowingRateBps: 800,
        fuelPriceIndex: 100,
        employmentDemandIndex: 100,
      },
    },
    player: {
      displayName: args.displayName?.trim() || preset.defaultName,
      scenarioId: args.scenarioId,
      goals: [...preset.goals],
      hoursAvailableToday: 8,
      skillLevels: { literacy: 0.1, labour: 0.1, enterprise: 0.05, markets: 0.05 },
      employmentStatus: args.scenarioId === "new_professional" ? "employed" : "unemployed",
      nextBillDay: preset.nextBillDay,
      nextBillAmountMinor: preset.nextBillAmountMinor,
      nextBillLabel: preset.nextBillLabel,
      debtMinor: 0,
      energy: 70,
      reputation: 50,
      monthlyIncomeMinor: args.scenarioId === "new_professional" ? 350_000 : 0,
      monthlyExpensesMinor: args.scenarioId === "new_professional" ? 120_000 : 0,
      ownedBusinesses: [],
      storyFlags: {},
      completedStories: [],
      decisionHistory: [],
    },
    ledger: [opening],
    cashMinor: preset.startingCashMinor,
    savingsMinor: 0,
    lastExplanation: {
      headline: "Your fictional life begins.",
      details: [
        `Scenario: ${preset.title}.`,
        `Starting cash ${formatOpening(preset.startingCashMinor)} — non-withdrawable educational money.`,
        "Simulated days advance only when you choose an action or Continue Day — closing the app does not punish you.",
      ],
      academyHint: "Academy lessons stay on their own roadmap; world time is separate.",
    },
    activeEvent: null,
    history: [],
    appliedRequestIds: [],
    narrative: emptyNarrative(),
  };

  if (args.scenarioId === "connected_lives") {
    state = startStory(state, "A01");
    state = {
      ...state,
      lastExplanation: {
        headline: "Chapter 1 opens — The Last Hundred.",
        details: [
          "Five playable stories intertwine. Your flags, debt, and cash change what appears next.",
          "Forty-five more catalogue stories are designed but not yet playable.",
        ],
        academyHint: "Market Lab remains a separate practice track for charts.",
      },
    };
  }

  return state;
}

function formatOpening(minor: number) {
  return `$${(minor / 100).toFixed(2)}`;
}
