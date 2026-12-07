import { ingestAcademy } from "./knowledge";
import { LocalKnowledgeRetriever } from "./retrieval";
import { tutor } from "./tutor";
import { inferAction, type TutorRequest } from "./contracts";
import type { MentorContext } from "./product-context";

const knowledge = new LocalKnowledgeRetriever(ingestAcademy("2026-11-28T00:00:00.000Z"));

/** Reuses the foundation; no storage, network, learner memory or game commands. */
export async function teachOffline(request: TutorRequest, context: MentorContext) {
  let knowledgeId = context.lessonId ?? request.knowledgeId;
  // Outside a lesson, a typed question that the current topic does not cover moves to the best-matching lesson.
  if (!context.lessonId && knowledgeId && (request.action ?? inferAction(request.query)) === "explain") {
    const hits = await knowledge.search(request.query);
    if (hits.length && !hits.some(hit => hit.entry.id === knowledgeId)) knowledgeId = hits[0].entry.id;
  }
  return tutor({ ...request, knowledgeId }, { knowledge, context: context.game });
}
