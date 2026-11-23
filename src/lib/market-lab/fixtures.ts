import type { NewsEvent, ScenarioMeta } from "./types";
import { ENGINE_VERSION } from "./types";

export const DEFAULT_SCENARIO: ScenarioMeta = {
  scenarioId: "mgl-explorer-v1",
  seed: 365001,
  engineVersion: ENGINE_VERSION,
  symbol: "MGL",
  name: "Miguel Global (fictional)",
  startingPriceCents: 10_000, // $100.00
  startingCashCents: 1_000_000, // $10,000.00
};

export const CURATED_NEWS: Omit<NewsEvent, "session">[] = [
  {
    headline: "NovaTech reports stronger-than-expected sales.",
    body: "A fictional company announces better sales than many expected. Expectations may shift — price direction is not guaranteed.",
    simulatedShock: 0.018,
    fictionalLabel: "Fictional scenario",
  },
  {
    headline: "EcoGrid faces supply delays.",
    body: "An imaginary supplier delay raises questions. Investors may disagree about what it means for near-term value.",
    simulatedShock: -0.015,
    fictionalLabel: "Fictional scenario",
  },
  {
    headline: "An economic report changes rate expectations.",
    body: "A fictional macro update moves rate expectations. Reactions can differ even when the headline is clear.",
    simulatedShock: -0.008,
    fictionalLabel: "Fictional scenario",
  },
  {
    headline: "Market uncertainty rises after a policy announcement.",
    body: "A fictional policy note increases uncertainty. Wider swings can appear without a single “correct” direction.",
    simulatedShock: 0.004,
    fictionalLabel: "Fictional scenario",
  },
  {
    headline: "Rival firm wins a large contract — analysts disagree on MGL impact.",
    body: "Fictional competitive news. Some expect pressure on MGL; others see no lasting effect.",
    simulatedShock: -0.012,
    fictionalLabel: "Fictional scenario",
  },
  {
    headline: "Quiet session: no major company-specific headlines.",
    body: "Absence of news is still information. Price can drift on positioning and liquidity alone.",
    simulatedShock: 0.001,
    fictionalLabel: "Fictional scenario",
  },
  {
    headline: "Broker note upgrades coverage — still only an opinion.",
    body: "A fictional research note can move short-term sentiment without changing fundamentals.",
    simulatedShock: 0.011,
    fictionalLabel: "Fictional scenario",
  },
];

export const FEE_BPS = 5; // 0.05% illustrative fee
export const SPREAD_BPS = 8; // illustrative half-spread approx via bid/ask skew
export const SLIPPAGE_BPS = 3;
export const MIN_PRICE_CENTS = 100; // $1.00 floor for pedagogy
/** More steps → more truthful wick/body shapes from one path. */
export const INTRADAY_STEPS = 24;
/** Regimes persist most of the time (pro-style “trend days”). */
export const REGIME_SWITCH_CHANCE = 0.1;
export const DEFAULT_SESSION_COUNT = 60;
