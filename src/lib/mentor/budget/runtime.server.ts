import "server-only";
import { createTokenBudgetManager, type TokenBudgetManager } from "./manager";
import {
  DEFAULT_TOKEN_BUDGET_CONFIG,
  providerQuotaStatusSchema,
  type ProviderQuotaStatus,
  type TokenBudgetConfig,
} from "./schema";

/**
 * Build budget config from server env without exposing secrets.
 * APINEX_API_KEY is never read here — quota verification is an operator status flag only.
 */
export function budgetConfigFromEnv(
  env: Record<string, string | undefined> = process.env,
): Partial<TokenBudgetConfig> {
  const stated = Number(env.MENTOR_STATED_ALLOCATION_TOKENS ?? DEFAULT_TOKEN_BUDGET_CONFIG.statedAllocationTokens);
  const statusRaw = env.MENTOR_PROVIDER_QUOTA_STATUS ?? "unverified";
  const status: ProviderQuotaStatus = providerQuotaStatusSchema.catch("unverified").parse(statusRaw);
  const note = env.MENTOR_PROVIDER_QUOTA_NOTE?.trim()
    || (status === "provider_confirmed"
      ? "Operator confirmed provider remaining allowance via subscription endpoint."
      : DEFAULT_TOKEN_BUDGET_CONFIG.providerQuotaNote);

  return {
    statedAllocationTokens: Number.isFinite(stated) && stated > 0 ? Math.floor(stated) : DEFAULT_TOKEN_BUDGET_CONFIG.statedAllocationTokens,
    providerQuotaStatus: status,
    providerQuotaNote: note.slice(0, 500),
    rateLimitPerMinute: Number(env.MENTOR_RATE_LIMIT_RPM ?? DEFAULT_TOKEN_BUDGET_CONFIG.rateLimitPerMinute) || 15,
    simpleModelId: env.MENTOR_SIMPLE_MODEL_ID ?? DEFAULT_TOKEN_BUDGET_CONFIG.simpleModelId,
    complexModelId: env.MENTOR_COMPLEX_MODEL_ID ?? DEFAULT_TOKEN_BUDGET_CONFIG.complexModelId,
    researchEnabled: env.MENTOR_RESEARCH_ENABLED === "true",
  };
}

let serverManager: TokenBudgetManager | null = null;

export function getServerTokenBudgetManager(): TokenBudgetManager {
  if (!serverManager) serverManager = createTokenBudgetManager(budgetConfigFromEnv());
  return serverManager;
}

export function resetServerTokenBudgetManagerForTests() {
  serverManager = null;
}
