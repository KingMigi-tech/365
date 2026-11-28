import { ingestAcademy } from "./knowledge";
import { LocalKnowledgeRetriever } from "./retrieval";
import { tutor } from "./tutor";
import type { TutorRequest } from "./contracts";
import type { MentorContext } from "./product-context";

const knowledge = new LocalKnowledgeRetriever(ingestAcademy("2026-11-28T00:00:00.000Z"));

/** Reuses the foundation; no storage, network, learner memory or game commands. */
export function teachOffline(request: TutorRequest, context: MentorContext) {
  return tutor({ ...request, knowledgeId: context.lessonId ?? request.knowledgeId },
    { knowledge, context: context.game });
}
