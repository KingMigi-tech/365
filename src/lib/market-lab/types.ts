/** Bump when price path generation changes — old saves keep their candles. */
export const ENGINE_VERSION = "1.1.0";

export type Regime = "bull" | "bear" | "range" | "volatile";

export type IntradayPoint = {
  t: number;
  priceCents: number;
};

export type Candle = {
  session: number;
  label: string;
  openCents: number;
  highCents: number;
  lowCents: number;
  closeCents: number;
  /** Illustrative volume — not real liquidity. */
  volume: number;
  path: IntradayPoint[];
};

export type NewsEvent = {
  session: number;
  headline: string;
  body: string;
  /** Internal pedagogical shock — never shown as a forecast. */
  simulatedShock: number;
  fictionalLabel: "Fictional scenario";
};

export type ScenarioMeta = {
  scenarioId: string;
  seed: number;
  engineVersion: string;
  symbol: string;
  name: string;
  startingPriceCents: number;
  startingCashCents: number;
};

export type OrderSide = "buy" | "sell";
export type OrderType = "market" | "limit";
export type OrderStatus = "pending" | "filled" | "rejected" | "cancelled";

export type VirtualOrder = {
  id: string;
  side: OrderSide;
  type: OrderType;
  quantity: number;
  limitPriceCents?: number;
  /** Entered after this session index (0-based). Evaluated from session+1. */
  enteredAfterSession: number;
  status: OrderStatus;
  rejectReason?: string;
  fillPriceCents?: number;
  feeCents?: number;
  filledAtSession?: number;
  createdAt: string;
  reason?: string;
};

export type Fill = {
  orderId: string;
  session: number;
  side: OrderSide;
  quantity: number;
  priceCents: number;
  feeCents: number;
  at: string;
};

export type Portfolio = {
  cashCents: number;
  shares: number;
  realizedPnlCents: number;
};

export type SkillId =
  | "market_basics"
  | "charts"
  | "candles"
  | "orders"
  | "risk"
  | "reflection";

export type SkillVector = Record<SkillId, number>;

export type LabLevel =
  | 0 // Explorer
  | 1 // Candle Builder
  | 2 // Market Detective
  | 3 // Guided Order
  | 4 // Risk Lab
  | 5; // Scenario Replay

export type DecisionKind = "wait" | "plan_buy" | "plan_sell";

export type TradeBias = "bullish" | "bearish" | "neutral";

/** How price reacted relative to the latest fictional headline (graded after reveal). */
export type NewsReaction = "confirm" | "ignore" | "reverse" | "none";

export type SessionDecision = {
  session: number;
  kind: DecisionKind;
  reason: string;
  hypothesis?: string;
  /** Pre-commit bias — required for strong process scores. */
  bias?: TradeBias;
  /** What would invalidate the thesis (plain English). */
  invalidation?: string;
  /** Max risk as % of virtual equity (educational, long-only). */
  maxRiskPct?: number;
  newsReaction?: NewsReaction;
};

export type StructureTag =
  | "higher_high"
  | "higher_low"
  | "lower_high"
  | "lower_low"
  | "inside_bar"
  | "gap_up"
  | "gap_down";

export type TimeframeId = "1S" | "1W";

export type MarketLabState = {
  version: 1;
  meta: ScenarioMeta;
  revealedSession: number;
  candles: Candle[];
  news: NewsEvent[];
  regimes: Regime[];
  decisions: SessionDecision[];
  orders: VirtualOrder[];
  fills: Fill[];
  portfolio: Portfolio;
  skills: SkillVector;
  journal: { id: string; at: string; text: string; session: number }[];
  lastFeedback: string | null;
  phase:
    | "intro"
    | "explain"
    | "observe"
    | "decision"
    | "reveal"
    | "feedback"
    | "reflect"
    | "nextSession";
};
