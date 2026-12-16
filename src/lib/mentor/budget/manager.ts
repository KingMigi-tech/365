import { consumeCacheReceipt } from "./cache";
import type { MentorQuota } from "../browser.server";
import {
  DEFAULT_TOKEN_BUDGET_CONFIG,
  budgetDashboardSchema,
  emptyUsage,
  tokenBudgetConfigSchema,
  weightedUnits,
  type BudgetDashboard,
  type BudgetFeature,
  type TokenBudgetConfig,
  type UsageBreakdown,
  type WarningLevel,
} from "./schema";

export type ReserveRequest = {
  requestId: string;
  feature: Exclude<BudgetFeature, "cache_avoided" | "offline_teaching">;
  conversationId?: string;
  maxInputTokens: number;
  maxOutputTokens: number;
  embeddingTokens?: number;
  researchTokens?: number;
  subject?: string;
};

export type ReserveResult =
  | { ok: true; reservationId: string; warningLevel: WarningLevel; weightedReserved: number }
  | { ok: false; reason: "exhausted" | "rate_limit" | "emergency_reserve" | "daily_cap" | "invalid" | "duplicate"; warningLevel: WarningLevel };

export type ActualUsage = {
  inputTokens: number;
  outputTokens: number;
  embeddingTokens?: number;
  researchTokens?: number;
};

type Reservation = {
  id: string;
  requestId: string;
  feature: ReserveRequest["feature"];
  conversationId?: string;
  subject?: string;
  weightedReserved: number;
  createdAt: number;
  status: "open" | "committed" | "released";
};

function addUsage(target: UsageBreakdown, delta: UsageBreakdown) {
  target.inputTokens += delta.inputTokens;
  target.outputTokens += delta.outputTokens;
  target.embeddingTokens += delta.embeddingTokens;
  target.researchTokens += delta.researchTokens;
  target.weightedAllowanceUnits += delta.weightedAllowanceUnits;
  target.avoidedInputTokens += delta.avoidedInputTokens;
  target.avoidedOutputTokens += delta.avoidedOutputTokens;
}

function cloneUsage(usage: UsageBreakdown): UsageBreakdown {
  return { ...usage };
}

function dayKey(now: number) {
  return new Date(now).toISOString().slice(0, 10);
}

/**
 * Central Mentor token budget. Process-local atomicity via a promise chain.
 * Production multi-isolate deployments must swap in a Durable Object later;
 * this manager still fail-closes and never exposes credentials.
 */
export function createTokenBudgetManager(
  configInput: Partial<TokenBudgetConfig> = {},
  now: () => number = Date.now,
) {
  const config = tokenBudgetConfigSchema.parse({ ...DEFAULT_TOKEN_BUDGET_CONFIG, ...configInput });
  const hardCapTokens = Math.floor(config.statedAllocationTokens * config.hardCapFraction);
  const emergencyReserveTokens = Math.floor(config.statedAllocationTokens * config.emergencyReserveFraction);

  const cumulative = emptyUsage();
  let daily = { ...emptyUsage(), day: dayKey(now()) };
  const byFeature = Object.fromEntries(
    (["live_teaching", "embedding", "research", "offline_teaching", "cache_avoided"] as const)
      .map(feature => [feature, emptyUsage()]),
  ) as Record<BudgetFeature, UsageBreakdown>;
  const byConversation = new Map<string, { inputTokens: number; outputTokens: number; weightedAllowanceUnits: number; requests: number }>();
  const reservations = new Map<string, Reservation>();
  const requestIds = new Set<string>();
  let outstandingWeighted = 0;
  let cacheHits = 0;
  let minuteWindow = 0;
  let minuteCount = 0;
  let chain: Promise<unknown> = Promise.resolve();

  function touchDaily(at: number) {
    const day = dayKey(at);
    if (daily.day !== day) daily = { ...emptyUsage(), day };
  }

  function touchMinute(at: number) {
    const window = Math.floor(at / 60_000);
    if (minuteWindow !== window) {
      minuteWindow = window;
      minuteCount = 0;
    }
  }

  function usedWeighted() {
    return cumulative.weightedAllowanceUnits + outstandingWeighted;
  }

  function warningLevel(): WarningLevel {
    const fraction = usedWeighted() / config.statedAllocationTokens;
    if (usedWeighted() >= hardCapTokens) return "exhausted";
    const [w70, w85, w95] = config.warningFractions;
    if (fraction >= w95) return "critical";
    if (fraction >= w85) return "high";
    if (fraction >= w70) return "watch";
    return "none";
  }

  function runExclusive<T>(work: () => T | Promise<T>): Promise<T> {
    const next = chain.then(work, work);
    chain = next.then(() => undefined, () => undefined);
    return next;
  }

  function usageFromActual(actual: ActualUsage): UsageBreakdown {
    if (![actual.inputTokens, actual.outputTokens, actual.embeddingTokens ?? 0, actual.researchTokens ?? 0]
      .every(value => Number.isSafeInteger(value) && value >= 0)) throw new Error("Invalid provider token usage");
    const embeddingTokens = actual.embeddingTokens ?? 0;
    const researchTokens = actual.researchTokens ?? 0;
    return {
      inputTokens: actual.inputTokens,
      outputTokens: actual.outputTokens,
      embeddingTokens,
      researchTokens,
      weightedAllowanceUnits: weightedUnits(
        actual.inputTokens,
        actual.outputTokens,
        embeddingTokens,
        researchTokens,
        config.freeModelAllowanceWeight,
      ),
      avoidedInputTokens: 0,
      avoidedOutputTokens: 0,
    };
  }

  async function reserve(input: ReserveRequest): Promise<ReserveResult> {
    return runExclusive(() => {
      if (!input.requestId || ![input.maxInputTokens, input.maxOutputTokens, input.embeddingTokens ?? 0, input.researchTokens ?? 0].every(value => Number.isSafeInteger(value) && value >= 0)) {
        return { ok: false as const, reason: "invalid" as const, warningLevel: warningLevel() };
      }
      if (requestIds.has(input.requestId)) {
        return { ok: false as const, reason: "duplicate" as const, warningLevel: warningLevel() };
      }
      if (input.feature === "research" && !config.researchEnabled) {
        // Research spend requires explicit enablement (M9.3 runtime / MENTOR_RESEARCH_ENABLED).
        return { ok: false as const, reason: "invalid" as const, warningLevel: warningLevel() };
      }

      const at = now();
      touchDaily(at);
      touchMinute(at);
      if (minuteCount >= config.rateLimitPerMinute) {
        return { ok: false as const, reason: "rate_limit" as const, warningLevel: warningLevel() };
      }

      const weighted = weightedUnits(
        input.maxInputTokens,
        input.maxOutputTokens,
        input.embeddingTokens ?? 0,
        input.researchTokens ?? 0,
        config.freeModelAllowanceWeight,
      );
      if (!Number.isSafeInteger(weighted) || weighted <= 0) {
        return { ok: false as const, reason: "invalid" as const, warningLevel: warningLevel() };
      }

      if (config.dailyTokenCap !== null && daily.weightedAllowanceUnits + [...reservations.values()].filter(reservation => reservation.status === "open" && dayKey(reservation.createdAt) === daily.day).reduce((sum, reservation) => sum + reservation.weightedReserved, 0) + weighted > config.dailyTokenCap) {
        return { ok: false as const, reason: "daily_cap" as const, warningLevel: warningLevel() };
      }

      const projected = usedWeighted() + weighted;
      if (projected > hardCapTokens) {
        return { ok: false as const, reason: "exhausted" as const, warningLevel: "exhausted" };
      }
      // Keep emergency reserve out of normal traffic even before hard-cap fraction.
      if (projected > config.statedAllocationTokens - emergencyReserveTokens) {
        return { ok: false as const, reason: "emergency_reserve" as const, warningLevel: warningLevel() };
      }

      const reservationId = crypto.randomUUID();
      requestIds.add(input.requestId);
      reservations.set(reservationId, {
        id: reservationId,
        requestId: input.requestId,
        feature: input.feature,
        conversationId: input.conversationId,
        subject: input.subject,
        weightedReserved: weighted,
        createdAt: at,
        status: "open",
      });
      outstandingWeighted += weighted;
      minuteCount += 1;
      return {
        ok: true as const,
        reservationId,
        warningLevel: warningLevel(),
        weightedReserved: weighted,
      };
    });
  }

  async function commit(reservationId: string, actual: ActualUsage) {
    return runExclusive(() => {
      const reservation = reservations.get(reservationId);
      if (!reservation || reservation.status !== "open") throw new Error("Unknown or closed reservation");
      const usage = usageFromActual(actual);
      // Unknown completion consumes the reservation floor. Report actual overage honestly;
      // the resulting exhausted budget blocks subsequent dispatch instead of truncating usage.
      const charge = {
        ...usage,
        weightedAllowanceUnits: Math.max(usage.weightedAllowanceUnits, reservation.weightedReserved),
      };
      outstandingWeighted -= reservation.weightedReserved;
      reservation.status = "committed";
      addUsage(cumulative, charge);
      touchDaily(now());
      if (dayKey(reservation.createdAt) === daily.day) addUsage(daily, charge);
      addUsage(byFeature[reservation.feature], charge);
      if (reservation.conversationId) {
        const row = byConversation.get(reservation.conversationId) ?? {
          inputTokens: 0, outputTokens: 0, weightedAllowanceUnits: 0, requests: 0,
        };
        row.inputTokens += charge.inputTokens;
        row.outputTokens += charge.outputTokens;
        row.weightedAllowanceUnits += charge.weightedAllowanceUnits;
        row.requests += 1;
        byConversation.set(reservation.conversationId, row);
      }
      return { warningLevel: warningLevel(), charged: charge };
    });
  }

  /** Definite pre-dispatch cancel only. Never call after an ambiguous provider timeout. */
  async function release(reservationId: string) {
    return runExclusive(() => {
      const reservation = reservations.get(reservationId);
      if (!reservation || reservation.status !== "open") throw new Error("Unknown or closed reservation");
      outstandingWeighted -= reservation.weightedReserved;
      reservation.status = "released";
      requestIds.delete(reservation.requestId);
      return { warningLevel: warningLevel() };
    });
  }

  async function reconcile(reservationId: string, providerUsage: ActualUsage) {
    return commit(reservationId, providerUsage);
  }

  async function recordCacheHit(input: {
    cacheHit?: { receipt: object };
    feature: BudgetFeature;
    avoidedInputTokens: number;
    avoidedOutputTokens: number;
    conversationId?: string;
  }) {
    return runExclusive(() => {
      if (!consumeCacheReceipt(input.cacheHit?.receipt)) return { avoidedWeightedUnits: 0 };
      if (![input.avoidedInputTokens, input.avoidedOutputTokens].every(value => Number.isSafeInteger(value) && value >= 0)) throw new Error("Invalid cache usage");
      cacheHits += 1;
      const avoided = {
        ...emptyUsage(),
        avoidedInputTokens: input.avoidedInputTokens,
        avoidedOutputTokens: input.avoidedOutputTokens,
        weightedAllowanceUnits: 0,
      };
      addUsage(cumulative, avoided);
      addUsage(byFeature.cache_avoided, avoided);
      touchDaily(now());
      addUsage(daily, avoided);
      return {
        avoidedWeightedUnits: weightedUnits(
          input.avoidedInputTokens,
          input.avoidedOutputTokens,
          0,
          0,
          config.freeModelAllowanceWeight,
        ),
      };
    });
  }

  async function recordOfflineTeaching() {
    return runExclusive(() => {
      // Offline extractive teaching costs zero provider tokens.
      addUsage(byFeature.offline_teaching, emptyUsage());
      return { warningLevel: warningLevel() };
    });
  }

  function snapshot(): BudgetDashboard {
    const at = now();
    touchDaily(at);
    touchMinute(at);
    const used = usedWeighted();
    return budgetDashboardSchema.parse({
      generatedAt: new Date(at).toISOString(),
      config: {
        statedAllocationTokens: config.statedAllocationTokens,
        providerQuotaStatus: config.providerQuotaStatus,
        providerQuotaNote: config.providerQuotaNote,
        emergencyReserveTokens,
        hardCapTokens,
        dailyTokenCap: config.dailyTokenCap,
        rateLimitPerMinute: config.rateLimitPerMinute,
        freeModelAllowanceWeight: config.freeModelAllowanceWeight,
        simpleModelId: config.simpleModelId,
        complexModelId: config.complexModelId,
        warningFractions: config.warningFractions,
        researchEnabled: config.researchEnabled,
      },
      cumulative: cloneUsage(cumulative),
      daily: { ...cloneUsage(daily), day: daily.day },
      remainingUnderHardCap: Math.max(0, hardCapTokens - used),
      remainingIncludingReserve: Math.max(0, config.statedAllocationTokens - cumulative.weightedAllowanceUnits),
      reservedOutstanding: outstandingWeighted,
      usedFractionOfAllocation: used / config.statedAllocationTokens,
      warningLevel: warningLevel(),
      byFeature: Object.fromEntries(
        Object.entries(byFeature).map(([feature, usage]) => [feature, cloneUsage(usage)]),
      ),
      byConversation: [...byConversation.entries()]
        .map(([conversationId, row]) => ({ conversationId, ...row }))
        .sort((a, b) => b.weightedAllowanceUnits - a.weightedAllowanceUnits)
        .slice(0, 50),
      cache: {
        hits: cacheHits,
        avoidedWeightedUnits: weightedUnits(
          cumulative.avoidedInputTokens,
          cumulative.avoidedOutputTokens,
          0,
          0,
          config.freeModelAllowanceWeight,
        ),
      },
      rateLimit: {
        windowStartedAt: minuteCount > 0 ? new Date(minuteWindow * 60_000).toISOString() : null,
        requestsInWindow: minuteCount,
        limitPerMinute: config.rateLimitPerMinute,
      },
    });
  }

  /** Adapter for the existing browser teaching MentorQuota seam. */
  function asMentorQuota(): MentorQuota {
    const pending = new Map<string, string>();
    return {
      async reserve(input) {
        const result = await reserve({
          requestId: input.requestId,
          feature: "live_teaching",
          subject: input.subject,
          maxInputTokens: input.maxInputTokens,
          maxOutputTokens: input.maxOutputTokens,
        });
        if (result.ok) pending.set(input.requestId, result.reservationId);
        return result.ok;
      },
      async reconcile(requestId, usage) {
        const id = pending.get(requestId);
        if (!id) throw new Error("Unknown request reservation");
        await commit(id, usage);
        pending.delete(requestId);
      },
    };
  }

  return {
    config,
    hardCapTokens,
    emergencyReserveTokens,
    reserve,
    commit,
    release,
    reconcile,
    recordCacheHit,
    recordOfflineTeaching,
    snapshot,
    asMentorQuota,
    warningLevel,
  };
}

export type TokenBudgetManager = ReturnType<typeof createTokenBudgetManager>;

let singleton: TokenBudgetManager | null = null;

/** Server singleton. Configure via env in budget/runtime.server.ts — never from the client. */
export function getTokenBudgetManager() {
  if (!singleton) singleton = createTokenBudgetManager();
  return singleton;
}

export function resetTokenBudgetManagerForTests() {
  singleton = null;
}
