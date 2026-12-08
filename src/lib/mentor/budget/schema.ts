import { z } from "zod";

/** Features that can spend or avoid Mentor AI allocation. Research spend requires researchEnabled. */
export const budgetFeatures = [
  "live_teaching",
  "embedding",
  "research",
  "offline_teaching",
  "cache_avoided",
] as const;

export type BudgetFeature = (typeof budgetFeatures)[number];

export const warningLevels = ["none", "watch", "high", "critical", "exhausted"] as const;
export type WarningLevel = (typeof warningLevels)[number];

export const providerQuotaStatusSchema = z.enum([
  "unverified",
  "operator_stated",
  "provider_confirmed",
]);

export type ProviderQuotaStatus = z.infer<typeof providerQuotaStatusSchema>;

/**
 * Operator-facing budget config. The stated 9M figure is NOT treated as a confirmed
 * APInex balance until an operator marks provider confirmation after checking
 * GET https://api.apinex.bond/v1/subscription (server-side only).
 */
export const tokenBudgetConfigSchema = z.object({
  statedAllocationTokens: z.number().int().positive().max(1_000_000_000_000),
  providerQuotaStatus: providerQuotaStatusSchema,
  providerQuotaNote: z.string().max(500),
  /** Fraction of allocation held as emergency reserve (not available for normal reserves). */
  emergencyReserveFraction: z.number().min(0.01).max(0.25),
  warningFractions: z.tuple([
    z.number().min(0.1).max(0.99),
    z.number().min(0.1).max(0.99),
    z.number().min(0.1).max(0.99),
  ]),
  /** Hard stop for normal traffic as a fraction of allocation (reserve remains). */
  hardCapFraction: z.number().min(0.5).max(0.99),
  dailyTokenCap: z.number().int().positive().nullable(),
  rateLimitPerMinute: z.number().int().positive().max(10_000),
  /** APInex free/deepseek-v4.1-flash public catalog weight (allowance × weight). */
  freeModelAllowanceWeight: z.number().int().positive().max(20),
  simpleModelId: z.string().min(1).max(120),
  complexModelId: z.string().min(1).max(120),
  /** When false, research feature reservations fail closed (default). */
  researchEnabled: z.boolean(),
}).strict().superRefine((config, ctx) => {
  const [a, b, c] = config.warningFractions;
  if (!(a < b && b < c && c <= config.hardCapFraction)) {
    ctx.addIssue({ code: "custom", message: "Warning fractions must increase and stay at or below the hard cap" });
  }
  if (config.emergencyReserveFraction + config.hardCapFraction > 1.0001) {
    ctx.addIssue({ code: "custom", message: "Hard cap plus emergency reserve cannot exceed allocation" });
  }
});

export type TokenBudgetConfig = z.infer<typeof tokenBudgetConfigSchema>;

export const usageBreakdownSchema = z.object({
  inputTokens: z.number().int().nonnegative(),
  outputTokens: z.number().int().nonnegative(),
  embeddingTokens: z.number().int().nonnegative(),
  researchTokens: z.number().int().nonnegative(),
  /** Weighted allowance units after applying free-model weight (ceil). */
  weightedAllowanceUnits: z.number().int().nonnegative(),
  avoidedInputTokens: z.number().int().nonnegative(),
  avoidedOutputTokens: z.number().int().nonnegative(),
}).strict();

export type UsageBreakdown = z.infer<typeof usageBreakdownSchema>;

export const featureUsageSchema = z.record(z.enum(budgetFeatures), usageBreakdownSchema);

/** Safe dashboard payload — never includes API keys or provider secrets. */
export const budgetDashboardSchema = z.object({
  generatedAt: z.iso.datetime(),
  config: z.object({
    statedAllocationTokens: z.number().int(),
    providerQuotaStatus: providerQuotaStatusSchema,
    providerQuotaNote: z.string(),
    emergencyReserveTokens: z.number().int(),
    hardCapTokens: z.number().int(),
    dailyTokenCap: z.number().int().nullable(),
    rateLimitPerMinute: z.number().int(),
    freeModelAllowanceWeight: z.number().int(),
    simpleModelId: z.string(),
    complexModelId: z.string(),
    warningFractions: z.tuple([z.number(), z.number(), z.number()]),
    researchEnabled: z.boolean(),
  }).strict(),
  cumulative: usageBreakdownSchema,
  daily: usageBreakdownSchema.extend({ day: z.string() }),
  remainingUnderHardCap: z.number().int(),
  remainingIncludingReserve: z.number().int(),
  reservedOutstanding: z.number().int(),
  usedFractionOfAllocation: z.number().min(0).max(2),
  warningLevel: z.enum(warningLevels),
  byFeature: featureUsageSchema,
  byConversation: z.array(z.object({
    conversationId: z.string(),
    inputTokens: z.number().int(),
    outputTokens: z.number().int(),
    weightedAllowanceUnits: z.number().int(),
    requests: z.number().int(),
  }).strict()).max(50),
  cache: z.object({
    hits: z.number().int(),
    avoidedWeightedUnits: z.number().int(),
  }).strict(),
  rateLimit: z.object({
    windowStartedAt: z.iso.datetime().nullable(),
    requestsInWindow: z.number().int(),
    limitPerMinute: z.number().int(),
  }).strict(),
}).strict();

export type BudgetDashboard = z.infer<typeof budgetDashboardSchema>;

export const DEFAULT_TOKEN_BUDGET_CONFIG: TokenBudgetConfig = {
  statedAllocationTokens: 9_000_000,
  providerQuotaStatus: "unverified",
  providerQuotaNote:
    "Operator stated 9,000,000 tokens. APInex public docs (Dec 2026): free/deepseek-v4.1-flash uses weighted free allowance (weight 3), not an unverified flat 9M balance. Confirm with GET /v1/subscription before treating any figure as provider-confirmed.",
  emergencyReserveFraction: 0.05,
  warningFractions: [0.7, 0.85, 0.95],
  hardCapFraction: 0.95,
  dailyTokenCap: null,
  rateLimitPerMinute: 15,
  freeModelAllowanceWeight: 3,
  simpleModelId: "free/deepseek-v4.1-flash",
  complexModelId: "free/deepseek-v4.1-flash",
  researchEnabled: false,
};

export function emptyUsage(): UsageBreakdown {
  return {
    inputTokens: 0,
    outputTokens: 0,
    embeddingTokens: 0,
    researchTokens: 0,
    weightedAllowanceUnits: 0,
    avoidedInputTokens: 0,
    avoidedOutputTokens: 0,
  };
}

export function weightedUnits(
  inputTokens: number,
  outputTokens: number,
  embeddingTokens: number,
  researchTokens: number,
  weight: number,
): number {
  const raw = inputTokens + outputTokens + embeddingTokens + researchTokens;
  return Math.ceil(raw * weight);
}
