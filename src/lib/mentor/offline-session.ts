import { tutor } from "./tutor";
import { inferAction, type TutorRequest, type TutorResponse } from "./contracts";
import type { MentorContext } from "./product-context";
import {
  recordTeachingMemory,
  type LearnerMemoryStore,
  type ShortTermContext,
} from "./memory";
import { compressKnowledgeExcerpts, compressMemoryHints } from "./budget/compression";
import { getTokenBudgetManager } from "./budget/manager";
import { isVagueFollowUp } from "./rag/tokenize";
import { createAcademyKnowledgeRuntime, type MentorKnowledgeRuntime } from "./rag/bootstrap";
import type { KnowledgeCorpus } from "./rag";

const FOLLOW_UP_ACTIONS = new Set(["simplify", "example", "deeper", "quiz", "hint", "answer", "retry", "beginning"]);

let runtimePromise: Promise<MentorKnowledgeRuntime> | null = null;

function getRuntime() {
  runtimePromise ??= createAcademyKnowledgeRuntime();
  return runtimePromise;
}

export type TeachOfflineOptions = {
  memory?: LearnerMemoryStore;
  subjectId?: string;
  shortTerm?: ShortTermContext;
  /** Test seam: inject a prepared runtime instead of the process singleton. */
  runtime?: MentorKnowledgeRuntime;
};

async function resolveKnowledgeId(
  request: TutorRequest,
  context: MentorContext,
  knowledge: MentorKnowledgeRuntime["knowledge"],
): Promise<string | undefined> {
  if (context.lessonId) return context.lessonId;
  // Explicit follow-up buttons keep the current lesson. Inferred style phrases do not.
  if (request.action && FOLLOW_UP_ACTIONS.has(request.action) && request.knowledgeId) return request.knowledgeId;

  const hits = await knowledge.search(request.query);
  if (hits.length) return hits[0].entry.id;
  if (isVagueFollowUp(request.query) && request.knowledgeId) return request.knowledgeId;
  return undefined;
}

/** Offline teaching with RAG topic selection and optional consented learner memory. */
export async function teachOffline(
  request: TutorRequest,
  context: MentorContext,
  options: TeachOfflineOptions = {},
): Promise<TutorResponse> {
  const runtime = options.runtime ?? await getRuntime();
  const knowledgeId = await resolveKnowledgeId(request, context, runtime.knowledge);

  const relevantMemory = options.memory && options.subjectId
    ? options.memory.retrieveRelevant(options.subjectId, request.query)
    : [];
  const corpusHits = knowledgeId || isVagueFollowUp(request.query)
    ? []
    : await runtime.corpus.retrieve(request.query, { limit: 2, tokenBudget: 400 });

  const reply = await tutor({ ...request, knowledgeId }, {
    knowledge: runtime.knowledge,
    context: context.game,
  });

  const notes = [...reply.limitations];
  const memory = compressMemoryHints(relevantMemory.map(record => record.summary));
  const memoryHint = memory.hints.length
    ? `Remembered (relevant only): ${memory.hints.join(" · ")}`
    : null;
  if (memoryHint && !notes.includes(memoryHint)) notes.push(memoryHint);
  // Bound retrieved corpus text — never attach full documents to the turn.
  const compressedCorpus = compressKnowledgeExcerpts(
    corpusHits.map(hit => ({ id: hit.document.id, text: hit.chunk.text })),
    { maxExcerpts: 2, maxChars: 400 },
  );
  if (compressedCorpus.excerpts.length && reply.status === "insufficient_knowledge") {
    notes.push("Retrieved educational sources were too weak to ground an answer. I am not inventing material.");
  }
  if (reply.status === "insufficient_knowledge" && !notes.some(note => /not invent|do not have authored/i.test(note))) {
    notes.push("Evidence is insufficient for a grounded answer.");
  }

  const response = { ...reply, limitations: notes.slice(0, 12) };
  // Keep optional memory failures from blocking a successful teaching answer.
  if (options.memory && options.subjectId) {
    try {
      recordTeachingMemory(options.memory, options.subjectId, request, response, options.shortTerm);
    } catch {
      response.limitations = [...response.limitations, "Mentor memory could not be updated for this turn."].slice(0, 12);
    }
  }
  // Offline extractive teaching is metered as zero provider spend.
  void getTokenBudgetManager().recordOfflineTeaching();
  return response;
}

export async function getMentorCorpus(): Promise<KnowledgeCorpus> {
  return (await getRuntime()).corpus;
}

/** Test helper to replace the process singleton. */
export function resetMentorKnowledgeRuntimeForTests() {
  runtimePromise = null;
}

export { inferAction };
