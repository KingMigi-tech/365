import { teachOffline, type TeachOfflineOptions } from "../offline-session";
import type { TutorRequest, TutorResponse } from "../contracts";
import type { MentorContext } from "../product-context";
import type { ResearchOrchestrator } from "./orchestrator";
import type { ResearchAnswer } from "./schema";

export type MentorResolvedAnswer = {
  mode: "local_knowledge" | "web_research" | "insufficient";
  local: TutorResponse;
  research: ResearchAnswer | null;
};

/**
 * Prefer authored knowledge. Only when the local answer is insufficient and
 * research assessment says external facts are needed do we invoke the pipeline.
 */
export async function resolveMentorAnswer(
  request: TutorRequest,
  context: MentorContext,
  options: TeachOfflineOptions & {
    research?: ResearchOrchestrator;
    conversationId?: string;
    researchRequestId?: string;
  } = {},
): Promise<MentorResolvedAnswer> {
  const local = await teachOffline(request, context, options);
  if (local.status === "grounded" && !options.research?.assess(request.query, { localGrounded: true }).needed) {
    return { mode: "local_knowledge", local, research: null };
  }

  const research = options.research;
  if (!research) {
    return { mode: "insufficient", local, research: null };
  }

  const need = research.assess(request.query, {
    localGrounded: false,
    localHitCount: local.excerpts.length,
  });
  if (!need.needed) {
    return { mode: "insufficient", local, research: null };
  }

  const answer = await research.run({
    question: request.query,
    requestId: options.researchRequestId ?? `research-${crypto.randomUUID()}`,
    conversationId: options.conversationId,
    localGrounded: false,
    localHitCount: local.excerpts.length,
  });

  if (answer.status === "grounded" || answer.status === "contested") {
    const merged: TutorResponse = {
      ...local,
      status: answer.status === "grounded" ? "grounded" : "insufficient_knowledge",
      message: answer.message.slice(0, 2000),
      citations: answer.citations.slice(0, 6).map(citation => ({
        sourceId: citation.sourceId, path: citation.url, href: citation.url,
        version: citation.retrievedAt, reviewStatus: "live_web" as const,
      })),
      limitations: [
        ...answer.limitations,
        "Citations below are live_web evidence, separate from Academy curriculum.",
        ...local.limitations,
      ].slice(0, 12),
      provider: "mentor-research-m9.3",
      fallback: false,
    };
    return { mode: "web_research", local: merged, research: answer };
  }

  return {
    mode: "insufficient",
    local: {
      ...local,
      limitations: [
        ...local.limitations,
        ...answer.limitations,
      ].slice(0, 12),
    },
    research: answer,
  };
}
