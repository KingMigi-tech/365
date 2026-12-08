import type { TokenBudgetConfig } from "./schema";

export type MentorOperation =
  | "source_selection"
  | "simple_explain"
  | "complex_explain"
  | "embedding"
  | "research";

/**
 * Prefer the smaller/faster free flash model for simple operations.
 * Complex teaching can use the configured complex model when Live is enabled.
 * Research is allowed only when budget.researchEnabled is true (M9.3).
 */
export function selectModelForOperation(
  operation: MentorOperation,
  config: Pick<TokenBudgetConfig, "simpleModelId" | "complexModelId"> & {
    researchEnabled?: boolean;
  },
): { modelId: string; allowed: boolean; reason: string } {
  const researchEnabled = Boolean(config.researchEnabled);
  switch (operation) {
    case "source_selection":
    case "simple_explain":
    case "embedding":
      return {
        modelId: config.simpleModelId,
        allowed: true,
        reason: "Simple Mentor operations use the smaller flash-class model when Live is enabled.",
      };
    case "complex_explain":
      return {
        modelId: config.complexModelId,
        allowed: true,
        reason: "Complex explanations may use the configured teaching model.",
      };
    case "research":
      return {
        modelId: config.simpleModelId,
        allowed: researchEnabled,
        reason: researchEnabled
          ? "Research uses the smaller flash-class model under the M9.3 budget gate."
          : "External research is disabled until MENTOR_RESEARCH_ENABLED is set.",
      };
    default:
      return { modelId: config.simpleModelId, allowed: false, reason: "Unknown operation" };
  }
}
