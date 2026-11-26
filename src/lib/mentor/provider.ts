import { z } from "zod";
import { usageSchema } from "./contracts";

export type SelectionPlan = Readonly<{
  task: "source_selection";
  candidates: ReadonlyArray<Readonly<{ id: string; text: string }>>;
  maximumSelections: number;
}>;
/** Deliberately narrower than free-form generation. No credentials, network or tools. */
export interface ModelAdapter {
  readonly id: string;
  select(plan: SelectionPlan, signal: AbortSignal): Promise<unknown>;
}
const selectionSchema = z.object({
  passageIds: z.array(z.string().min(1).max(120)).min(1).max(6), usage: usageSchema,
}).strict();
export const zeroUsage = { inputTokens: 0, outputTokens: 0, estimatedCostMicroUsd: 0 } as const;
export const offlineAdapter: ModelAdapter = {
  id: "offline-extractive-v1",
  async select(plan) { return { passageIds: plan.candidates.slice(0, plan.maximumSelections).map(c => c.id), usage: zeroUsage }; },
};

export async function selectSources(plan: SelectionPlan, adapter: ModelAdapter = offlineAdapter, timeoutMs = 500) {
  if (!Number.isFinite(timeoutMs) || timeoutMs < 1 || timeoutMs > 5000) throw new Error("Invalid provider timeout");
  if (!plan.candidates.length || plan.candidates.length > 6 || plan.candidates.reduce((sum, c) => sum + c.text.length, 0) > 12000 ||
      !Number.isInteger(plan.maximumSelections) || plan.maximumSelections < 1 || plan.maximumSelections > 6 ||
      new Set(plan.candidates.map(c => c.id)).size !== plan.candidates.length)
    throw new Error("Invalid or unbounded teaching plan");
  const allowed = new Set(plan.candidates.map(c => c.id));
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const started = performance.now();
  try {
    const safePlan = Object.freeze({ ...plan, candidates: Object.freeze(plan.candidates.map(c => Object.freeze({ ...c }))) });
    const raw = await Promise.race([
      Promise.resolve().then(() => adapter.select(safePlan, controller.signal)),
      new Promise<never>((_, reject) => { timer = setTimeout(() => { controller.abort(); reject(new Error("timeout")); }, timeoutMs); }),
    ]);
    const result = selectionSchema.parse(raw);
    if (result.passageIds.length > plan.maximumSelections || new Set(result.passageIds).size !== result.passageIds.length ||
        result.passageIds.some(id => !allowed.has(id))) throw new Error("Ungrounded provider response");
    return { ...result, provider: adapter.id, fallback: false, latencyMs: performance.now() - started };
  } catch {
    controller.abort();
    // Failed external/test adapter usage is unknown, never silently reported as free.
    return {
      passageIds: plan.candidates.slice(0, plan.maximumSelections).map(c => c.id), usage: adapter === offlineAdapter ? zeroUsage : null,
      provider: offlineAdapter.id, fallback: true, latencyMs: performance.now() - started,
    };
  } finally { if (timer !== undefined) clearTimeout(timer); }
}
