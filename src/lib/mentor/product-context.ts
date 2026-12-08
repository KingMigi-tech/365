import type { DayLesson } from "@/curriculum/types";
import type { LifeState } from "@/domain/life/types";
import { visibleScenario } from "@/lib/market-lab/engine";
import type { MarketLabState } from "@/lib/market-lab/types";
import { projectGameContext, type GameContext } from "./context";

export type MentorContext = {
  area: "academy" | "lab" | "life";
  identity: string;
  title: string;
  lessonId?: string;
  facts: readonly string[];
  game?: GameContext;
};
const money = (minor: number) => (minor / 100).toFixed(2);

export function academyMentorContext(lesson: DayLesson): MentorContext {
  if (lesson.publicationStatus !== "published") throw new Error("Published lesson required");
  return { area: "academy", identity: lesson.id, title: `Day ${lesson.day} · ${lesson.title}`,
    lessonId: lesson.id, facts: [
      `learningDay ${lesson.day}; published lesson version ${lesson.version}`,
      "Academy progress and XP are unchanged by Mentor practice.",
      ...lesson.learningObjectives.slice(0, 3),
    ] };
}

/** Explicit allowlist: no future candles, shocks, journals, orders or free-text plans. */
export function labMentorContext(state: MarketLabState): MentorContext {
  const visible = visibleScenario(state);
  return { area: "lab", identity: `lab:${state.meta.scenarioId}:${state.meta.seed}`, title: "Your fictional market",
    facts: [
      "Fictional market · read-only snapshot",
      `Scenario ${state.meta.scenarioId} · seed ${state.meta.seed}`,
      `Revealed session ${state.revealedSession + 1}`,
      `Last revealed close: ${money(visible.lastCloseCents)} virtual dollars`,
      "Mentor cannot execute trades or change Lab balances.",
      "Future prices and personal trade notes are excluded. These facts are not a forecast.",
    ] };
}

export function lifeMentorContext(state: LifeState | null): MentorContext {
  const empty: MentorContext = { area: "life", identity: "life:none", title: "Your fictional life",
    facts: ["Begin or restore a life to see its read-only context."] };
  if (!state) return empty;
  try {
    const game = projectGameContext(state);
    const bill = game.recordedObligation;
    return { area: "life", identity: `life:${game.scenarioId}`, title: "Your fictional life", game,
      facts: [
        `worldDay ${game.simulatedDay} · ${game.activeStoryId ?? game.scenarioId}`,
        `Cash ${money(game.cashMinor)} MGL · savings ${money(game.savingsMinor)} MGL`,
        `Debt principal ${money(game.debtPrincipalMinor)} MGL`,
        bill ? `Recorded bill: ${money(bill.amountMinor)} MGL due on world day ${bill.dueDay}` : "No bill recorded in the current bill slot.",
        "Only the single recorded bill is represented. Principal and repayment are different amounts.",
        "Mentor cannot change Life balances, obligations or story progress.",
        ...(game.currentEvent ? [`Current event: ${game.currentEvent.title}`] : []),
      ] };
  } catch {
    return { ...empty, facts: ["Life context unavailable: this snapshot could not be reconciled. Your save has not been changed."] };
  }
}
