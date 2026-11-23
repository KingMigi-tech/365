/** Life Engine — fictional simulation money (integer minor units / cents). */
export type MoneyMinor = number;
export type CurrencyCode = "MGL"; // fictional Miguel currency unit (pegged 1:1 to display $)

export const LIFE_ENGINE_VERSION = "0.1.0";
export const WORLD_STORE_KEY = "miguel365.world.v1";

export type ScenarioId = "ten_dollar_start" | "new_professional";

export type EconomicIndicators = {
  inflationIndex: number;
  borrowingRateBps: number;
  fuelPriceIndex: number;
  employmentDemandIndex: number;
};

export type WorldState = {
  worldId: string;
  scenarioId: ScenarioId;
  seed: number;
  simulatedDay: number;
  engineVersion: string;
  currency: CurrencyCode;
  economicIndicators: EconomicIndicators;
};

export type AccountId = "cash" | "savings" | "income" | "expense" | "equity";

export type LedgerEntry = {
  id: string;
  worldId: string;
  simulatedDay: number;
  currency: CurrencyCode;
  /** Signed amount in minor units: + increases cash when category is inflow via postings. */
  amountMinor: MoneyMinor;
  debitAccountId: AccountId;
  creditAccountId: AccountId;
  sourceActionId: string;
  idempotencyKey: string;
  category: string;
  memo: string;
};

export type SkillId = "literacy" | "labour" | "enterprise" | "markets";

export type PlayerLife = {
  displayName: string;
  scenarioId: ScenarioId;
  goals: string[];
  hoursAvailableToday: number;
  skillLevels: Record<SkillId, number>;
  employmentStatus: "unemployed" | "gig" | "employed";
  nextBillDay: number;
  nextBillAmountMinor: MoneyMinor;
  nextBillLabel: string;
};

export type StoryChoice = {
  id: string;
  label: string;
  summary: string;
  /** Known cost now (cash out), 0 if none. */
  costMinor: MoneyMinor;
  hoursCost: number;
  riskNote: string;
};

export type ActiveEvent = {
  eventId: string;
  title: string;
  body: string;
  educationalObjective: string;
  choices: StoryChoice[];
};

export type DayExplanation = {
  headline: string;
  details: string[];
  academyHint?: string;
};

export type LifeState = {
  version: 1;
  world: WorldState;
  player: PlayerLife;
  ledger: LedgerEntry[];
  /** Derived caches refreshed after each tick — source of truth remains ledger. */
  cashMinor: MoneyMinor;
  savingsMinor: MoneyMinor;
  lastExplanation: DayExplanation | null;
  activeEvent: ActiveEvent | null;
  history: { day: number; choiceId: string; eventId: string }[];
  appliedRequestIds: string[];
};

export type LifeAction =
  | { type: "choose"; choiceId: string; requestId: string }
  | { type: "continue_day"; requestId: string };
