import { z } from "zod";
import type { LifeState } from "@/domain/life/types";
import { cashFromLedger, savingsFromLedger } from "@/domain/life/ledger";

const money = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const label = z.string().max(2000);
const day = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
export const gameContextSchema = z.object({
  fictional: z.literal(true), currency: z.literal("MGL"), simulatedDay: day,
  scenarioId: z.enum(["ten_dollar_start", "new_professional", "connected_lives"]),
  activeStoryId: label.nullable(), nodeId: label.nullable(), episodeId: z.literal("ep01_last_hundred").nullable(),
  currentEvent: z.object({ id: label, title: label, objective: label }).strict().nullable(),
  cashMinor: money, savingsMinor: money, debtPrincipalMinor: money,
  recordedObligation: z.object({ dueDay: day, amountMinor: money, label }).strict().nullable(),
  obligationCoverage: z.literal("single-recorded-bill-only"),
  skills: z.object({ literacy: z.number().finite(), labour: z.number().finite(), enterprise: z.number().finite(), markets: z.number().finite() }).strict(),
  recentDecisions: z.array(z.object({ day, choiceId: label, eventId: label }).strict()).max(12),
  pendingStories: z.array(z.object({ storyId: label, unlockDay: day }).strict()).max(12),
}).strict();
type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
export type GameContext = DeepReadonly<z.infer<typeof gameContextSchema>>;

function freeze<T>(value: T): DeepReadonly<T> {
  if (value && typeof value === "object") {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value as DeepReadonly<T>;
}

/** No store, action dispatcher or live object reference crosses this boundary. */
export function projectGameContext(state: LifeState): GameContext {
  for (const entry of state.ledger) {
    money.parse(entry.amountMinor);
    if (entry.currency !== state.world.currency) throw new Error("Ledger currency mismatch");
  }
  if (cashFromLedger(state.ledger) !== state.cashMinor || savingsFromLedger(state.ledger) !== state.savingsMinor)
    throw new Error("Game balances disagree with ledger");
  return freeze(gameContextSchema.parse({
    fictional: true, currency: state.world.currency, simulatedDay: state.world.simulatedDay,
    scenarioId: state.world.scenarioId, activeStoryId: state.narrative.activeStoryId, nodeId: state.narrative.nodeId,
    episodeId: state.world.scenarioId === "connected_lives" && state.narrative.activeStoryId === "A01" ? "ep01_last_hundred" : null,
    currentEvent: state.activeEvent ? { id: state.activeEvent.eventId, title: state.activeEvent.title, objective: state.activeEvent.educationalObjective } : null,
    cashMinor: state.cashMinor, savingsMinor: state.savingsMinor, debtPrincipalMinor: state.player.debtMinor,
    recordedObligation: state.player.nextBillAmountMinor > 0 ? {
      dueDay: state.player.nextBillDay, amountMinor: state.player.nextBillAmountMinor, label: state.player.nextBillLabel,
    } : null,
    obligationCoverage: "single-recorded-bill-only", skills: state.player.skillLevels,
    recentDecisions: state.history.slice(-12), pendingStories: state.narrative.pending.slice(0, 12),
  }));
}
