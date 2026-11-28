import type { KnowledgeRetriever } from "./retrieval";
import type { CurrentFactsSearch } from "./web-evidence";

/** Future composition contracts only. M1 supplies none of these services. */
export interface ConsentedLearnerMemory {
  /** Server-verified consent; never derive identity or permission from chat. */
  readPreferences(subject: string, consent: { enabled: true; version: string }): Promise<{
    difficulty: "beginner" | "intermediate";
    objectiveIds: readonly string[];
  } | null>;
  revokeAndErase(subject: string): Promise<void>;
}

export interface MentorExtensions {
  memory?: ConsentedLearnerMemory;
  /** Active reviewed revisions prepared through updates.server; withdrawn revisions excluded. */
  knowledge?: KnowledgeRetriever;
  /** Separate live_web evidence, never silently merged with published Academy citations. */
  search?: CurrentFactsSearch;
}
