import type { TutorRequest, TutorResponse } from "../contracts";
import type { ConsentedLearnerMemory } from "../extensions";
import {
  MEMORY_CONSENT_VERSION,
  digestQuestion,
  type MemoryRecord,
} from "./schema";
import {
  createLearnerMemoryStore,
  createLocalMemoryPersistence,
  createMemoryPersistence,
  type LearnerMemoryStore,
} from "./store";

export type ShortTermTurn = { question: string; knowledgeId?: string | null; status?: string };

/** Session-only chat context. Cleared on refresh unless the panel is still mounted. Never persisted as a transcript. */
export function createShortTermContext(limit = 24) {
  const turns: ShortTermTurn[] = [];
  return {
    push(turn: ShortTermTurn) {
      turns.push(turn);
      if (turns.length > limit) turns.shift();
    },
    clear() { turns.length = 0; },
    list() { return [...turns]; },
    /** Compact digest for long-term storage — not a full transcript. */
    digest(topic?: string | null): string | null {
      if (!turns.length) return null;
      const recent = turns.slice(-3).map(turn => turn.knowledgeId ?? "educational discussion").join(" / ");
      return topic ? `${topic}: ${recent}` : recent;
    },
  };
}

export type ShortTermContext = ReturnType<typeof createShortTermContext>;

export function createConsentedLearnerMemory(store: LearnerMemoryStore): ConsentedLearnerMemory {
  return {
    async readPreferences(subject, consent) {
      if (!consent.enabled || consent.version !== MEMORY_CONSENT_VERSION) return null;
      const active = store.listActive(subject);
      const difficulty = active.find(record => record.key === "preference.difficulty");
      const goals = active.filter(record => record.kind === "goal");
      const level = difficulty?.summary === "intermediate" || difficulty?.summary === "advanced"
        ? "intermediate"
        : difficulty?.summary === "beginner"
          ? "beginner"
          : "beginner";
      return {
        difficulty: level,
        objectiveIds: goals.map(record => record.key.replace(/^goal\./, "")),
      };
    },
    async revokeAndErase(subject) {
      const envelope = store.getEnvelope();
      if (envelope.subjectId !== subject) throw new Error("Memory subject isolation violation");
      store.revokeAndErase();
    },
  };
}

/** Apply teaching outcomes into long-term memory when consent is on. Never writes game saves. */
export function recordTeachingMemory(
  store: LearnerMemoryStore,
  subjectId: string,
  request: TutorRequest,
  response: TutorResponse,
  shortTerm?: ShortTermContext,
) {
  shortTerm?.push({ question: request.query, knowledgeId: response.knowledgeId, status: response.status });
  const envelope = store.getEnvelope();
  if (!envelope.consent?.enabled || envelope.subjectId !== subjectId) return [];

  const written: MemoryRecord[] = [];
  const remember = (input: Parameters<LearnerMemoryStore["remember"]>[1]) => {
    written.push(store.remember(subjectId, input));
  };

  if (response.knowledgeId && response.status === "grounded") {
    remember({
      kind: "lesson",
      key: `lesson.${response.knowledgeId}`,
      summary: `Studied ${response.knowledgeId} with the Mentor`,
      tags: [response.knowledgeId, response.action],
      confidence: 0.7,
      provenance: { source: "system", detail: "mentor-session" },
    });
    remember({
      kind: "question",
      key: `question.${response.knowledgeId}.${hashKey(request.query)}`,
      summary: digestQuestion(request.query, response.knowledgeId),
      tags: [response.knowledgeId],
      confidence: 0.6,
      provenance: { source: "conversation" },
    });
  }

  if (response.feedback) {
    const quizId = request.quizId ?? "unknown";
    if (response.feedback.correct) {
      remember({
        kind: "mastery",
        key: `mastery.${response.knowledgeId ?? "unknown"}.${quizId}`,
        summary: `Answered ${quizId} correctly`,
        tags: [response.knowledgeId ?? "unknown", "quiz"],
        confidence: 0.8,
        provenance: { source: "quiz", detail: quizId },
      });
    } else {
      remember({
        kind: "misconception",
        key: `misconception.${response.knowledgeId ?? "unknown"}.${quizId}`,
        summary: `Missed ${quizId}: revisit the lesson explanation`,
        tags: [response.knowledgeId ?? "unknown", "quiz", "mistake"],
        confidence: 0.75,
        provenance: { source: "quiz", detail: quizId },
      });
    }
  }

  const digest = shortTerm?.digest(response.knowledgeId);
  if (digest && response.knowledgeId) {
    remember({
      kind: "conversation",
      key: `conversation.${response.knowledgeId}`,
      summary: digest.slice(0, 500),
      tags: [response.knowledgeId, "digest"],
      confidence: 0.5,
      provenance: { source: "conversation" },
    });
  }

  return written;
}

function hashKey(value: string): string {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  return hash.toString(36);
}

let browserStore: LearnerMemoryStore | null = null;

/** Guest memory is tab-session-only (sessionStorage). Account persistence remains M9.8. */
export function getBrowserMemoryStore(): LearnerMemoryStore {
  if (typeof window === "undefined") return createLearnerMemoryStore(createMemoryPersistence());
  if (!browserStore) {
    // Do not import anonymous legacy localStorage records into a guest session.
    try { window.localStorage.removeItem("miguel365.mentor.memory.v1"); }
    catch { /* Storage can be unavailable; guest memory never reads localStorage. */ }
    browserStore = createLearnerMemoryStore(createLocalMemoryPersistence(window.sessionStorage));
  }
  return browserStore;
}

export function resetBrowserMemoryStoreForTests() {
  browserStore = null;
}

export function createTestMemoryStore() {
  return createLearnerMemoryStore(createMemoryPersistence());
}

export function formatMemoryHint(records: readonly MemoryRecord[]): string | null {
  if (!records.length) return null;
  return `Remembered (relevant only): ${records.map(record => record.summary).join(" · ")}`;
}
