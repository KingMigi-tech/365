import type { LifeState } from "../types";
import type { StoryEligibility } from "./schema";

export function meetsEligibility(state: LifeState, rule?: StoryEligibility): boolean {
  if (!rule) return true;
  const cash = state.cashMinor;
  const debt = state.player.debtMinor;
  const flags = state.player.storyFlags;
  const completed = new Set(state.player.completedStories);
  const day = state.world.simulatedDay;

  if (rule.minCashMinor != null && cash < rule.minCashMinor) return false;
  if (rule.maxCashMinor != null && cash > rule.maxCashMinor) return false;
  if (rule.minDebtMinor != null && debt < rule.minDebtMinor) return false;
  if (rule.maxDebtMinor != null && debt > rule.maxDebtMinor) return false;
  if (rule.employmentIn && !rule.employmentIn.includes(state.player.employmentStatus)) return false;
  if (rule.minWorldDay != null && day < rule.minWorldDay) return false;
  if (rule.maxWorldDay != null && day > rule.maxWorldDay) return false;

  if (rule.requireFlags) {
    for (const [k, v] of Object.entries(rule.requireFlags)) {
      if (flags[k] !== v) return false;
    }
  }
  if (rule.forbidFlags) {
    for (const k of rule.forbidFlags) {
      if (flags[k] !== undefined && flags[k] !== false && flags[k] !== 0) return false;
    }
  }
  if (rule.requireCompleted) {
    for (const id of rule.requireCompleted) if (!completed.has(id)) return false;
  }
  if (rule.forbidCompleted) {
    for (const id of rule.forbidCompleted) if (completed.has(id)) return false;
  }
  if (rule.minSkill) {
    for (const [skill, min] of Object.entries(rule.minSkill)) {
      const cur = state.player.skillLevels[skill as keyof typeof state.player.skillLevels] ?? 0;
      if (cur < (min ?? 0)) return false;
    }
  }
  return true;
}
