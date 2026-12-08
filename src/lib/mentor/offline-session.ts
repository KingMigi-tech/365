import { ingestAcademy } from "./knowledge";
import { LocalKnowledgeRetriever } from "./retrieval";
import { tutor } from "./tutor";
import { inferAction, type TutorRequest, type TutorResponse } from "./contracts";
import type { MentorContext } from "./product-context";
import {
  formatMemoryHint,
  recordTeachingMemory,
  type LearnerMemoryStore,
  type ShortTermContext,
} from "./memory";

const knowledge = new LocalKnowledgeRetriever(ingestAcademy("2026-11-28T00:00:00.000Z"));

export type TeachOfflineOptions = {
  memory?: LearnerMemoryStore;
  subjectId?: string;
  shortTerm?: ShortTermContext;
};

/** Offline teaching. Optional consented memory receives structured updates and a bounded relevant hint. */
export async function teachOffline(
  request: TutorRequest,
  context: MentorContext,
  options: TeachOfflineOptions = {},
): Promise<TutorResponse> {
  let knowledgeId = context.lessonId ?? request.knowledgeId;
  // Outside a lesson, a typed question that the current topic does not cover moves to the best-matching lesson.
  if (!context.lessonId && knowledgeId && (request.action ?? inferAction(request.query)) === "explain") {
    const hits = await knowledge.search(request.query);
    if (hits.length && !hits.some(hit => hit.entry.id === knowledgeId)) knowledgeId = hits[0].entry.id;
  }

  const relevant = options.memory && options.subjectId
    ? options.memory.retrieveRelevant(options.subjectId, request.query)
    : [];
  const reply = await tutor({ ...request, knowledgeId }, { knowledge, context: context.game });
  const hint = formatMemoryHint(relevant);
  const response = hint && !reply.limitations.includes(hint)
    ? { ...reply, limitations: [...reply.limitations, hint].slice(0, 12) }
    : reply;

  if (options.memory && options.subjectId) {
    recordTeachingMemory(options.memory, options.subjectId, request, response, options.shortTerm);
  }
  return response;
}
