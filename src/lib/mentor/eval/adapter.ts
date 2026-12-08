import { teachOffline } from "../offline-session";
import type { TutorRequest, TutorResponse } from "../contracts";
import type { MentorContext } from "../product-context";
import { FROZEN_BASELINE_ID } from "./schema";

export type EvalMentorAdapter = {
  versionId: string;
  /** True only for the frozen M9.0 offline extractive configuration. */
  isFrozenBaseline: boolean;
  answer(request: TutorRequest, context: MentorContext): Promise<TutorResponse>;
};

const labContext: MentorContext = {
  area: "lab",
  identity: "eval:lab",
  title: "Evaluation",
  facts: ["Evaluation harness · read-only"],
};

/**
 * Frozen baseline: current offline extractive path labeled as the M9.0 benchmark.
 * Equivalent configuration means the same teachOffline contract with no Live/web/video spend.
 */
export function createFrozenBaselineAdapter(): EvalMentorAdapter {
  return {
    versionId: FROZEN_BASELINE_ID,
    isFrozenBaseline: true,
    async answer(request) {
      return teachOffline(request, labContext);
    },
  };
}

/** Candidate mentor under test — same offline path unless a custom answer fn is supplied. */
export function createCandidateAdapter(
  versionId: string,
  answer: EvalMentorAdapter["answer"] = async (request, context) => teachOffline(request, context),
): EvalMentorAdapter {
  return {
    versionId,
    isFrozenBaseline: false,
    answer: async (request, context = labContext) => answer(request, context),
  };
}

export function defaultEvalContext(): MentorContext {
  return labContext;
}
