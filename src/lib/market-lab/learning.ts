import type { DecisionKind, LabLevel, SkillId, SkillVector } from "./types";

export const DEFAULT_WEIGHTS = {
  concept: 0.35,
  risk: 0.3,
  reasoning: 0.2,
  reflection: 0.15,
} as const;

/** Starting product hypothesis — not a validated psychometric instrument. */
export function learningScore(parts: {
  conceptAccuracy: number;
  riskAdherence: number;
  reasoning: number;
  reflection: number;
}) {
  const clamp = (n: number) => Math.max(0, Math.min(1, n));
  return (
    DEFAULT_WEIGHTS.concept * clamp(parts.conceptAccuracy) +
    DEFAULT_WEIGHTS.risk * clamp(parts.riskAdherence) +
    DEFAULT_WEIGHTS.reasoning * clamp(parts.reasoning) +
    DEFAULT_WEIGHTS.reflection * clamp(parts.reflection)
  );
}

export function emptySkills(): SkillVector {
  return {
    market_basics: 0,
    charts: 0,
    candles: 0,
    orders: 0,
    risk: 0,
    reflection: 0,
  };
}

export function bumpSkill(skills: SkillVector, id: SkillId, delta: number): SkillVector {
  return {
    ...skills,
    [id]: Math.max(0, Math.min(1, skills[id] + delta)),
  };
}

export function labLevelFromProgress(args: {
  maxCompletedDay: number;
  skills: SkillVector;
}): LabLevel {
  const { maxCompletedDay, skills } = args;
  if (maxCompletedDay < 4) return 0;
  if (maxCompletedDay < 6 || skills.charts < 0.35) return 0;
  if (skills.candles < 0.4) return 1;
  if (skills.orders < 0.35 || maxCompletedDay < 7) return 2;
  if (skills.risk < 0.45) return 3;
  if (skills.reflection < 0.5) return 4;
  return 5;
}

export function scoreDecision(args: {
  kind: DecisionKind;
  reasonLength: number;
  conceptOk: boolean;
  followedRiskRule: boolean;
  reflectionLength: number;
  /** Structured plan present (bias + invalidation + risk %). */
  hasTradePlan?: boolean;
  invalidationLength?: number;
  maxRiskPct?: number;
}) {
  const reasoning = Math.min(1, args.reasonLength / 40);
  const reflection = Math.min(1, args.reflectionLength / 40);
  const conceptAccuracy = args.conceptOk ? 1 : 0.35;
  let riskAdherence = args.followedRiskRule ? 1 : 0.4;
  if (args.hasTradePlan) {
    const inv = Math.min(1, (args.invalidationLength ?? 0) / 24);
    const riskOk =
      args.maxRiskPct != null && args.maxRiskPct > 0 && args.maxRiskPct <= 2 ? 1 : 0.55;
    riskAdherence = Math.min(1, 0.45 * riskAdherence + 0.35 * inv + 0.2 * riskOk);
  }
  // Wait with good reasoning can still earn top learning credit — no trade-count bonus.
  const waitBonus = args.kind === "wait" && reasoning >= 0.5 ? 0.05 : 0;
  const planBonus = args.hasTradePlan && (args.invalidationLength ?? 0) >= 12 ? 0.04 : 0;
  return Math.min(
    1,
    learningScore({ conceptAccuracy, riskAdherence, reasoning, reflection }) + waitBonus + planBonus,
  );
}

export function nextChallengeHint(skills: SkillVector): string {
  const entries = Object.entries(skills) as [SkillId, number][];
  entries.sort((a, b) => a[1] - b[1]);
  const weakest = entries[0]![0];
  const hints: Record<SkillId, string> = {
    market_basics: "Review why price can move without guaranteeing a direction.",
    charts: "Practise reading the time and price axes on the line chart.",
    candles: "Rebuild one candle’s OHLC from a session path before trading tools unlock.",
    orders: "Preview a virtual order’s cash impact — still optional; Wait remains valid.",
    risk: "Name a risk limit before planning any buy or sell.",
    reflection: "Write what the outcome did — and did not — prove about your hypothesis.",
  };
  return hints[weakest];
}
