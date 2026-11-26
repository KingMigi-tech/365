import type { SkillId } from "../types";

export type StoryCategory = "A" | "B" | "C" | "D" | "E" | "F" | "G";

export type StoryEligibility = {
  /** Minimum cash (inclusive). */
  minCashMinor?: number;
  maxCashMinor?: number;
  minDebtMinor?: number;
  maxDebtMinor?: number;
  requireFlags?: Record<string, boolean | number | string>;
  forbidFlags?: string[];
  requireCompleted?: string[];
  forbidCompleted?: string[];
  employmentIn?: Array<"unemployed" | "gig" | "employed">;
  minSkill?: Partial<Record<SkillId, number>>;
  minWorldDay?: number;
  maxWorldDay?: number;
};

export type NarrativeEffect =
  | {
      type: "ledger";
      /** Positive = money into cash (income/loan); negative = expense from cash. */
      amountMinor: number;
      memo: string;
      category: string;
      /** When true, amountMinor>0 is a loan draw (increases debt). */
      asDebtDraw?: boolean;
      /** When true, amountMinor<0 magnitude reduces debt (repayment). */
      asDebtRepay?: boolean;
    }
  | { type: "savings_transfer"; amountMinor: number }
  | { type: "skill"; skill: SkillId; delta: number }
  | { type: "flag"; key: string; value: boolean | number | string }
  | { type: "clear_flag"; key: string }
  | { type: "employment"; status: "unemployed" | "gig" | "employed" }
  | { type: "hours"; delta: number }
  | { type: "energy"; delta: number }
  | { type: "reputation"; delta: number }
  | { type: "monthly_income"; amountMinor: number }
  | { type: "monthly_expenses"; amountMinor: number }
  | { type: "business"; id: string; action: "add" | "remove" }
  | { type: "schedule_story"; storyId: string; afterDays: number }
  | { type: "complete_story"; storyId: string }
  | { type: "set_bill"; dayOffset: number; amountMinor: number; label: string };

export type NarrativeChoice = {
  id: string;
  label: string;
  summary: string;
  riskNote: string;
  hoursCost: number;
  /** Soft cost hint for UI (enforced via ledger effects). */
  costMinor: number;
  require?: StoryEligibility;
  effects: NarrativeEffect[];
  /** Next node id, or `end:<endingId>`. */
  next: string;
};

export type NarrativeNode = {
  id: string;
  title: string;
  body: string;
  educationalObjective: string;
  choices: NarrativeChoice[];
};

export type NarrativeStoryDef = {
  id: string;
  title: string;
  category: StoryCategory;
  blurb: string;
  /** One-line financial lesson surfaced after completion. */
  lesson: string;
  eligibility: StoryEligibility;
  startNodeId: string;
  nodes: Record<string, NarrativeNode>;
  /** Soft links for dependency graph / catalogue. */
  linksTo: string[];
  /** If true, story is authored but not wired into the runtime picker yet. */
  playable: boolean;
};

export type CatalogueEntry = {
  id: string;
  title: string;
  category: StoryCategory;
  startingSituation: string;
  mainDecisions: string[];
  consequenceSketch: string;
  linksTo: string[];
  playable: boolean;
};

export type PendingStory = {
  storyId: string;
  unlockDay: number;
};

export type NarrativeRuntime = {
  activeStoryId: string | null;
  nodeId: string | null;
  pending: PendingStory[];
  /** Last ending id for UI. */
  lastEndingId: string | null;
};
