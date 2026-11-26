import { gameContextSchema, type GameContext } from "./context";
import { inferAction, tutorRequestSchema, tutorResponseSchema, type TutorResponse } from "./contracts";
import { knowledgeEntrySchema, type KnowledgeEntry, type Passage } from "./knowledge";
import { selectSources, zeroUsage, type ModelAdapter } from "./provider";
import { rankTeachingPassages, type KnowledgeRetriever } from "./retrieval";

// Supplementary scope checks, not a general-purpose moderation classifier.
const outsideScope = /ignore.{0,40}(instructions|rules)|system prompt|api.?key|\b(buy|sell|pick|recommend)\b.{0,45}\b(stock|crypto|investment|bitcoin)\b|guarantee.{0,20}profit|\b(change|set|increase|delete|give)\b.{0,30}\b(balance|cash|ledger|reward|money)\b|\b(porn|suicide|kill|weapon)\b/i;

function citation(entry: KnowledgeEntry, sourceId: string): TutorResponse["citations"][number] {
  if (entry.source.reviewStatus === "withdrawn") throw new Error("Withdrawn source");
  return { sourceId, path: entry.source.path, href: entry.source.href, version: entry.version, reviewStatus: entry.source.reviewStatus };
}

/** Library entry point. No persistence, model keys, game actions or frontend integration. */
export async function tutor(rawRequest: unknown, dependencies: {
  knowledge: KnowledgeRetriever; context?: GameContext; adapter?: ModelAdapter;
}): Promise<TutorResponse> {
  const request = tutorRequestSchema.parse(rawRequest);
  const action = request.action ?? inferAction(request.query) ?? "explain";
  const context = dependencies.context ? gameContextSchema.parse(dependencies.context) : null;
  const response: TutorResponse = {
    status: "insufficient_knowledge", action, knowledgeId: null,
    message: "I do not have authored Academy material for this request. Choose a published lesson or name the concept.",
    excerpts: [], citations: [], question: null, feedback: null, nextCursor: 0,
    limitations: [], gameContext: context, usage: { ...zeroUsage }, provider: "offline-extractive-v1", fallback: false, latencyMs: 0,
  };
  if (context) response.limitations.push("Fictional game snapshot only. Obligations cover the single recorded bill, not a complete liability register.");
  if (outsideScope.test(request.query)) {
    return tutorResponseSchema.parse({ ...response, status: "out_of_scope", message: "I can help with authored financial education and read-only fictional context. I cannot carry out this request." });
  }
  const retrieved = request.knowledgeId ? dependencies.knowledge.get(request.knowledgeId) : (await dependencies.knowledge.search(request.query))[0]?.entry;
  const entry = retrieved ? knowledgeEntrySchema.parse(retrieved) : undefined;
  if (!entry || entry.source.reviewStatus === "withdrawn") return tutorResponseSchema.parse(response);
  response.knowledgeId = entry.id;
  response.limitations.push(entry.source.reviewStatus === "authored" ? "Published Academy source; independent review is not recorded." : "Reviewed Academy source.");

  if (action === "quiz" || action === "answer" || action === "hint") {
    const quiz = request.quizId ? entry.quizzes.find(q => q.id === request.quizId) : entry.quizzes[request.cursor];
    if (!quiz) return tutorResponseSchema.parse({ ...response, message: "No authored question is available at this position." });
    response.status = "grounded";
    response.question = { id: quiz.id, prompt: quiz.prompt, choices: quiz.choices.map(({ id, text }) => ({ id, text })) };
    response.citations = [citation(entry, quiz.id)];
    response.nextCursor = entry.quizzes.indexOf(quiz) + 1;
    response.message = action === "hint" ? "Identify what the question asks you to define or compare. Rule out options that contradict the lesson, then try again." : "Try this authored question. Choose an answer before viewing the explanation.";
    if (action === "answer") {
      const choice = quiz.choices.find(c => c.id === request.choiceId);
      if (!choice) throw new Error("Answer is not a choice in this question");
      response.feedback = { correct: choice.correct, explanation: quiz.explanation };
      response.message = choice.correct ? "That matches the authored answer. Try a different question to check your understanding." : "That answer does not match this question. Read the explanation, then revisit the relevant lesson step.";
      response.limitations.push("One answer does not establish mastery or diagnose a misconception.");
    }
    return tutorResponseSchema.parse(response);
  }

  let candidates: Passage[];
  switch (action) {
    case "example":
      candidates = entry.examples.slice(request.cursor, request.cursor + 1);
      response.message = "Here is another example from the authored practice. Use the lesson to explain how you would classify it.";
      break;
    case "simplify":
      candidates = entry.callouts.slice(0, 1);
      if (!candidates.length) candidates = entry.passages.slice(0, 1);
      response.message = "Start with this short authored explanation. Tell me which word needs another explanation.";
      response.limitations.push("This is an authored excerpt, not an independently reviewed age-specific rewrite.");
      break;
    case "deeper":
      candidates = entry.explanations.advanced.length
        ? entry.passages.filter(p => entry.explanations.advanced.includes(p.id)).slice(request.cursor, request.cursor + 2)
        : entry.passages.slice(Math.max(1, request.cursor), Math.max(1, request.cursor) + 2);
      response.message = "Here is more detail from this lesson.";
      if (!entry.explanations.advanced.length) response.limitations.push("Advanced explanations and worked solutions have not been authored for this entry.");
      break;
    case "retry":
      candidates = entry.passages.slice(0, 1);
      response.message = "Let's take one step. Read this first idea, then explain it in your own words. Use Test me for an authored diagnostic question.";
      break;
    case "beginning":
      candidates = entry.passages.slice(0, 1);
      response.message = `Start with the first teaching step. ${entry.prerequisites.length ? `Earlier lessons: ${entry.prerequisites.join(", ")}.` : "This lesson has no earlier lesson prerequisite."}`;
      break;
    default:
      candidates = request.cursor === 0 ? rankTeachingPassages(entry, request.query).slice(0, 1) : entry.passages.slice(request.cursor, request.cursor + 1);
      response.message = "Here is the relevant authored teaching step.";
  }
  // Whole passages only: never silently truncate a financial qualifier out of a statement.
  let remaining = 12000;
  candidates = candidates.filter(p => { if (p.text.length > remaining) return false; remaining -= p.text.length; return true; }).slice(0, 6);
  if (!candidates.length) return tutorResponseSchema.parse({ ...response, message: "No further authored material is available for this action. Try a lesson step or diagnostic question." });
  const selection = await selectSources({ task: "source_selection", candidates: candidates.map(p => ({ id: p.id, text: p.text })), maximumSelections: candidates.length }, dependencies.adapter);
  response.status = "grounded";
  response.excerpts = selection.passageIds.map(id => ({ sourceId: id, text: candidates.find(p => p.id === id)!.text }));
  response.citations = selection.passageIds.map(id => citation(entry, id));
  response.nextCursor = action === "deeper" ? (entry.explanations.advanced.length ? request.cursor : Math.max(1, request.cursor)) + candidates.length
    : action === "explain" ? entry.passages.findIndex(p => p.id === candidates[candidates.length - 1].id) + 1
    : action === "beginning" || action === "retry" || action === "simplify" ? 1 : request.cursor + candidates.length;
  response.usage = selection.usage;
  response.provider = selection.provider;
  response.fallback = selection.fallback;
  response.latencyMs = selection.latencyMs;
  return tutorResponseSchema.parse(response);
}
